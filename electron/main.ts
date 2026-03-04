import { app, BrowserWindow, ipcMain, shell } from 'electron';
import { spawn, spawnSync } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import { registerIpcHandlers } from './ipcHandlers';
import { getSkillsApiService } from './services/skillsApi';

let mainWindow: BrowserWindow | null = null;

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: '#0a0a0a',
    titleBarStyle: 'hiddenInset',
    frame: process.platform === 'darwin' ? false : true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();
  // 注册数据库和同步相关的IPC处理器
  registerIpcHandlers();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// ============================================
// Skills CLI IPC Handlers
// ============================================

// Execute skills CLI command
function runSkillsCommand(args: string[]): Promise<{ stdout: string; stderr: string; code: number }> {
  return new Promise((resolve) => {
    const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const child = spawn(npx, ['-y', 'skills', ...args], {
      shell: true,
      env: { ...process.env, FORCE_COLOR: '0' },
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      resolve({ stdout, stderr, code: code || 0 });
    });

    child.on('error', (err) => {
      resolve({ stdout: '', stderr: err.message, code: 1 });
    });
  });
}

// Get installed skills from .agents directory
function getInstalledSkills(): { name: string; path: string; agent: string; scope: 'global' | 'local' }[] {
  const skills: { name: string; path: string; agent: string; scope: 'global' | 'local' }[] = [];
  
  const checkDir = (baseDir: string, scope: 'global' | 'local') => {
    const agentsDir = path.join(baseDir, '.agents', 'skills');
    if (fs.existsSync(agentsDir)) {
      try {
        const skillDirs = fs.readdirSync(agentsDir);
        for (const skillName of skillDirs) {
          const skillPath = path.join(agentsDir, skillName);
          if (fs.statSync(skillPath).isDirectory()) {
            skills.push({
              name: skillName,
              path: skillPath,
              agent: 'universal',
              scope,
            });
          }
        }
      } catch (e) {
        console.error(`Failed to read skills directory ${agentsDir}:`, e);
      }
    }

    // Also check agent-specific directories
    const agentConfigs = [
      { dir: '.claude', agent: 'claude-code' },
      { dir: '.cursor', agent: 'cursor' },
      { dir: '.github-copilot', agent: 'github-copilot' },
      { dir: '.codex', agent: 'codex' },
      { dir: '.gemini', agent: 'gemini-cli' },
    ];

    for (const config of agentConfigs) {
      const agentSkillsDir = path.join(baseDir, config.dir, 'skills');
      if (fs.existsSync(agentSkillsDir)) {
        try {
          const skillDirs = fs.readdirSync(agentSkillsDir);
          for (const skillName of skillDirs) {
            const skillPath = path.join(agentSkillsDir, skillName);
            const stat = fs.lstatSync(skillPath);
            if (stat.isDirectory() || stat.isSymbolicLink()) {
              skills.push({
                name: skillName,
                path: skillPath,
                agent: config.agent,
                scope,
              });
            }
          }
        } catch (e) {
          console.error(`Failed to read agent skills directory ${agentSkillsDir}:`, e);
        }
      }
    }
  };

  // Check global (home directory)
  checkDir(os.homedir(), 'global');
  
  // Check local (current working directory)
  checkDir(process.cwd(), 'local');

  return skills;
}

// Read skill lock file
function readSkillLock(): Record<string, any> {
  const lockPath = path.join(os.homedir(), '.agents', '.skill-lock.json');
  try {
    const content = fs.readFileSync(lockPath, 'utf-8');
    return JSON.parse(content);
  } catch {
    return { version: 3, skills: {} };
  }
}

// IPC Handlers
ipcMain.handle('skills:find', async (_event, query: string) => {
  const result = await runSkillsCommand(['find', query, '--json']);
  return result;
});

ipcMain.handle('skills:add', async (_event, source: string, options: { global?: boolean; agents?: string[]; skills?: string[] }) => {
  const args = ['add', source];
  if (options.global) args.push('-g');
  if (options.agents?.length) args.push('-a', ...options.agents);
  if (options.skills?.length) args.push('-s', ...options.skills);
  args.push('-y'); // Skip prompts
  
  const result = await runSkillsCommand(args);
  return result;
});

ipcMain.handle('skills:list', async () => {
  const skills = getInstalledSkills();
  const lock = readSkillLock();
  return { skills, lock };
});

ipcMain.handle('skills:remove', async (_event, skillName: string, options: { global?: boolean }) => {
  const args = ['remove', skillName, '-y'];
  if (options.global) args.push('-g');
  
  const result = await runSkillsCommand(args);
  return result;
});

ipcMain.handle('skills:check', async () => {
  const result = await runSkillsCommand(['check']);
  return result;
});

ipcMain.handle('skills:update', async () => {
  const result = await runSkillsCommand(['update']);
  return result;
});

ipcMain.handle('skills:init', async (_event, name: string, targetDir?: string) => {
  const cwd = targetDir || process.cwd();
  const args = ['init', name];
  
  return new Promise((resolve) => {
    const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const child = spawn(npx, ['-y', 'skills', ...args], {
      shell: true,
      cwd,
      env: { ...process.env, FORCE_COLOR: '0' },
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      resolve({ stdout, stderr, code: code || 0, path: path.join(cwd, name) });
    });

    child.on('error', (err) => {
      resolve({ stdout: '', stderr: err.message, code: 1, path: path.join(cwd, name) });
    });
  });
});

ipcMain.handle('shell:openExternal', async (_event, url: string) => {
  // 验证 URL 安全性：只允许 http/https 协议
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      console.error(`Blocked openExternal with unsafe protocol: ${parsedUrl.protocol}`);
      return;
    }
    await shell.openExternal(url);
  } catch (e) {
    console.error('Invalid URL for openExternal:', url, e);
  }
});

ipcMain.handle('shell:openPath', async (_event, filePath: string) => {
  await shell.openPath(filePath);
});

// Open folder picker dialog
ipcMain.handle('shell:selectFolder', async (_event) => {
  // 使用 Electron 对话框选择文件夹
  const { dialog } = await import('electron');
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory', 'createDirectory'],
    title: '选择项目文件夹',
  });

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true };
  }

  return { canceled: false, path: result.filePaths[0] };
});

// Open terminal and run skills command
ipcMain.handle('shell:openTerminal', async (_event, command: string, cwd?: string) => {
  const platform = process.platform;

  try {
    if (platform === 'win32') {
      // Windows: 使用 cmd 的 start 命令启动新的 PowerShell 窗口
      const { spawn } = await import('child_process');
      const workDir = cwd || process.cwd();
      // 使用 start 命令启动新的 PowerShell 窗口，确保窗口可见
      // -NoExit 保持窗口打开，-Command 执行命令
      const fullCommand = `cd '${workDir}'; ${command}; Write-Host '命令执行完成' -ForegroundColor Green`;
      const cmd = spawn('cmd.exe', [
        '/c',
        'start',
        'powershell.exe',
        '-NoExit',
        '-Command',
        fullCommand
      ], {
        cwd: workDir,
        detached: true,
        stdio: 'ignore',
      });
      cmd.unref();
    } else if (platform === 'darwin') {
      // macOS: 使用 zsh 执行命令
      const { spawn } = await import('child_process');
      // 使用 AppleScript 打开 Terminal 并执行 zsh 命令
      const script = `tell app "Terminal" to do script "cd '${cwd || process.cwd()}' && zsh -c '${command}'"`;
      const osascript = spawn('osascript', ['-e', script], {
        detached: true,
        stdio: 'ignore',
      });
      osascript.unref();
    } else {
      // Linux: 使用 bash 执行命令
      const { spawn } = await import('child_process');
      // 尝试常见的终端模拟器
      const terminals = ['gnome-terminal', 'konsole', 'xfce4-terminal', 'xterm'];
      let launched = false;

      for (const terminal of terminals) {
        try {
          const term = spawn(terminal, {
            cwd: cwd || process.cwd(),
            detached: true,
            stdio: 'ignore',
          });

          // 不同终端的参数不同
          if (terminal === 'gnome-terminal') {
            spawn(terminal, ['--', 'bash', '-c', `cd '${cwd || process.cwd()}' && ${command}; exec bash`], {
              cwd: cwd || process.cwd(),
              detached: true,
              stdio: 'ignore',
            });
          } else if (terminal === 'konsole') {
            spawn(terminal, ['-e', 'bash', '-c', `cd '${cwd || process.cwd()}' && ${command}; exec bash`], {
              cwd: cwd || process.cwd(),
              detached: true,
              stdio: 'ignore',
            });
          } else if (terminal === 'xfce4-terminal') {
            spawn(terminal, ['-x', 'bash', '-c', `cd '${cwd || process.cwd()}' && ${command}; exec bash`], {
              cwd: cwd || process.cwd(),
              detached: true,
              stdio: 'ignore',
            });
          } else {
            spawn(terminal, ['-e', 'bash', '-c', `cd '${cwd || process.cwd()}' && ${command}; exec bash`], {
              cwd: cwd || process.cwd(),
              detached: true,
              stdio: 'ignore',
            });
          }
          launched = true;
          break;
        } catch (e) {
          continue;
        }
      }

      if (!launched) {
        // 如果所有终端都失败，尝试直接执行
        const xterm = spawn('xterm', ['-e', 'bash', '-c', `cd '${cwd || process.cwd()}' && ${command}; exec bash`], {
          cwd: cwd || process.cwd(),
          detached: true,
          stdio: 'ignore',
        });
        xterm.unref();
      }
    }
    return { success: true };
  } catch (error) {
    console.error('打开终端失败:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
});

// Search skills from API (优先使用本地 API，失败后回退到公开 API)
ipcMain.handle('skills:search', async (_event, query: string, page = 1, limit = 12) => {
  const apiService = getSkillsApiService(true);
  try {
    const result = await apiService.searchSkills({
      search: query,
      page,
      limit,
      sortBy: 'stars',
    });
    return result;
  } catch (error) {
    console.error('本地 API 失败，尝试公开 API:', error);
    try {
      const fallbackService = new (await import('./services/skillsApi')).SkillsApiService(false);
      const result = await fallbackService.searchSkills({
        search: query,
        page,
        limit,
        sortBy: 'stars',
      });
      return result;
    } catch (fallbackError) {
      console.error('公开 API 也失败:', fallbackError);
      const result = await runSkillsCommand(['find', query]);
      return { skills: [], error: result.stderr || 'Search failed', rawOutput: result.stdout };
    }
  }
});
