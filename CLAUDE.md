# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install dependencies
npm install

# Development mode (concurrently runs Vite dev server + Electron)
npm run dev

# Build
npm run build              # Build both main and renderer
npm run build:main         # Build Electron main process only
npm run build:renderer     # Build React renderer only

# Package for production
npm run package

# Run tests
npm run test
npm run test:ui            # Run tests with UI
npm run test:coverage      # Run tests with coverage report
```

## Architecture Overview

This is an Electron desktop application for managing AI agent skills. It uses a dual-process architecture:

### Process Structure
- **Main Process** (`electron/`) - Electron main process handling system-level operations
- **Renderer Process** (`src/`) - React 18 UI running in Vite
- **IPC Bridge** (`electron/preload.ts`) - Exposes `window.electronAPI` to renderer via contextBridge

### Main Process (`electron/`)
- `main.ts` - Entry point, window creation, Skills CLI command execution
- `preload.ts` - Security bridge exposing typed API to renderer
- `ipcHandlers.ts` - IPC handlers for database sync operations
- `services/`
  - `skillsApi.ts` - Skills search API (supports local API at `127.0.0.1:5612` and public `skills.sh` API)
  - `syncService.ts` - Syncs skills from API to database with deduplication
  - `database/` - Database layer with SQLite (default) and PostgreSQL support

### Renderer Process (`src/`)
- `App.tsx` - Root with lazy-loaded pages, ErrorBoundary, ToastProvider
- `pages/` - SearchPage, InstallPage, InstalledPage, UpdatesPage, CreatePage
- `components/` - Sidebar, Toast, ConfirmDialog, Avatar, SkeletonLoader, ErrorBoundary

### Data Flow
1. Renderer calls `window.electronAPI.skills.*` methods
2. IPC invokes handlers in `main.ts` and `ipcHandlers.ts`
3. Services layer handles API calls (`skillsApi.ts`) and database operations (`database/`)
4. Skills CLI commands executed via `spawn('npx', ['skills', ...])`

### Database
- Default: SQLite at `~/.skills-gui/skills.db`
- Configurable: PostgreSQL via `DB_TYPE` environment variable
- Schema: `skills` table with indexes on author, name, stars, updated_at

### Type Sharing
- `electron/shared/types.ts` - Shared types between main and renderer processes
