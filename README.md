# Skills Manager

🎨 **Skills CLI 可视化管理工具** - 一个现代化的 Electron 桌面应用，用于管理 AI 代理技能。

![Skills Manager](./screenshot.png)

## ✨ 功能特性

- 🔍 **搜索技能** - 从 skills.sh 搜索超过 1000+ 开源技能
- 📦 **安装技能** - 从 GitHub 仓库一键安装到多个 AI 代理
- 📋 **管理已安装** - 查看、筛选和删除已安装的技能
- 🔄 **检查更新** - 检测并更新技能到最新版本
- ➕ **创建技能** - 初始化新技能模板

## 🚀 快速开始

### 安装依赖

```bash
cd skills-gui
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建生产版本

```bash
npm run build
npm run package
```

## 📁 项目结构

```
skills-gui/
├── electron/           # Electron 主进程
│   ├── main.ts        # 主进程入口
│   └── preload.ts     # 预加载脚本 (IPC 桥接)
├── src/               # React 渲染进程
│   ├── components/    # UI 组件
│   │   └── Sidebar.tsx
│   ├── pages/         # 页面组件
│   │   ├── SearchPage.tsx
│   │   ├── InstallPage.tsx
│   │   ├── InstalledPage.tsx
│   │   ├── UpdatesPage.tsx
│   │   └── CreatePage.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── tsconfig.json
```

## 🛠 技术栈

- **Electron** - 跨平台桌面应用框架
- **React 18** - 用户界面库
- **TypeScript** - 类型安全
- **Vite** - 快速构建工具
- **Tailwind CSS** - 原子化 CSS 框架
- **Lucide React** - 图标库

## 📖 使用说明

### 搜索技能

1. 在搜索框输入关键词（如 `react`, `testing`, `design`）
2. 点击搜索或按回车
3. 浏览搜索结果，点击"安装"按钮一键安装

### 安装技能

1. 输入 GitHub 仓库地址（如 `vercel-labs/agent-skills`）
2. 选择安装范围（全局/项目）
3. 可选择特定代理
4. 点击"安装技能"

### 管理已安装

- 查看所有已安装的技能
- 按范围（全局/项目）筛选
- 打开技能文件夹
- 删除不需要的技能

### 检查更新

1. 点击"检查更新"
2. 查看可用更新列表
3. 点击"更新全部"一键升级

### 创建技能

1. 输入技能名称（小写字母和连字符）
2. 点击"创建技能"
3. 编辑生成的 SKILL.md 文件
4. 推送到 GitHub 分享

## 📄 许可证

MIT License

## 🔗 相关链接

- [Skills CLI](https://github.com/vercel-labs/skills)
- [skills.sh](https://skills.sh/)
- [Agent Skills 生态系统](https://github.com/vercel-labs/agent-skills)
