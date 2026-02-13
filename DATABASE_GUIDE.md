# 数据库配置指南

本项目支持两种数据库：**SQLite**（默认）和 **PostgreSQL**。

## 🎯 选择数据库

### SQLite（推荐，默认）

**优点**：
- ✅ 零配置，开箱即用
- ✅ 无需安装额外软件
- ✅ 单文件数据库，易于备份和迁移
- ✅ 适合个人使用和小型团队

**缺点**：
- ⚠️ 不支持并发写入
- ⚠️ 大数据量（>100万条）时性能下降

### PostgreSQL

**优点**：
- ✅ 高性能，支持海量数据
- ✅ 支持并发操作
- ✅ 强大的查询优化
- ✅ 适合团队协作和生产环境

**缺点**：
- ⚠️ 需要安装和配置 PostgreSQL 服务
- ⚠️ 配置相对复杂

## 📦 快速开始

### 使用 SQLite（默认，零配置）

```bash
# 1. 安装依赖
npm install

# 2. 启动应用（无需其他配置）
npm run dev
```

数据库文件会自动创建在：`~/.skills-gui/skills.db`

### 使用 PostgreSQL

#### 1. 安装 PostgreSQL

**Windows**:
```bash
# 从官网下载安装
https://www.postgresql.org/download/windows/
```

**macOS**:
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Linux**:
```bash
sudo apt-get install postgresql-14
sudo systemctl start postgresql
```

#### 2. 创建数据库

```bash
# 以 postgres 用户登录
psql -U postgres

# 创建数据库
CREATE DATABASE skills_db;

# 退出
\q
```

#### 3. 配置环境变量

复制 `.env.example` 为 `.env`：

```env
# 设置数据库类型为 PostgreSQL
DB_TYPE=postgresql

# PostgreSQL 配置
DB_HOST=localhost
DB_PORT=5432
DB_NAME=skills_db
DB_USER=postgres
DB_PASSWORD=your_password
```

#### 4. 启动应用

```bash
npm run dev
```

## ⚙️ 配置选项

### 环境变量

在 `.env` 文件中配置：

```env
# ===== 数据库类型 =====
# sqlite (默认) 或 postgresql
DB_TYPE=sqlite

# ===== SQLite 配置 =====
# 数据库文件路径（可选，默认: ~/.skills-gui/skills.db）
SQLITE_PATH=/path/to/your/database.db

# ===== PostgreSQL 配置 =====
DB_HOST=localhost
DB_PORT=5432
DB_NAME=skills_db
DB_USER=postgres
DB_PASSWORD=postgres

# ===== API 配置 =====
SKILLS_API_URL=http://127.0.0.1:5612/business/invoke
```

### 代码中配置（高级）

在 `electron/main.ts` 中自定义数据库配置：

```typescript
import { getDatabaseService } from './services/database'

// SQLite 配置
const db = getDatabaseService({
  type: 'sqlite',
  sqlitePath: '/custom/path/skills.db'
})

// PostgreSQL 配置
const db = getDatabaseService({
  type: 'postgresql',
  pgHost: 'localhost',
  pgPort: 5432,
  pgDatabase: 'skills_db',
  pgUser: 'postgres',
  pgPassword: 'password'
})
```

## 🗄️ 数据库架构

两种数据库使用相同的表结构：

### skills 表

| 字段 | 类型 | 说明 | 索引 |
|------|------|------|------|
| id | TEXT/VARCHAR(500) | 主键，技能唯一ID | ✅ PRIMARY |
| name | TEXT/VARCHAR(255) | 技能名称 | ✅ INDEX |
| description | TEXT | 技能描述 | |
| author | TEXT/VARCHAR(255) | 作者名称 | ✅ INDEX |
| author_avatar | TEXT | 作者头像URL | |
| branch | TEXT/VARCHAR(100) | Git分支 | |
| forks | INTEGER | Fork数量 | |
| github_url | TEXT | GitHub仓库URL | |
| path | TEXT | 文件路径 | |
| stars | INTEGER | Star数量 | ✅ INDEX (DESC) |
| updated_at | INTEGER/BIGINT | 更新时间戳 | ✅ INDEX (DESC) |
| created_at | TIMESTAMP/INTEGER | 记录创建时间 | |
| last_synced_at | TIMESTAMP/INTEGER | 最后同步时间 | |

## 🔄 数据迁移

### 从 SQLite 迁移到 PostgreSQL

```bash
# 1. 安装 pgloader（macOS）
brew install pgloader

# 2. 迁移数据
pgloader ~/.skills-gui/skills.db postgresql://postgres:password@localhost/skills_db
```

### 从 PostgreSQL 迁移到 SQLite

```bash
# 1. 导出数据
pg_dump -U postgres skills_db > skills_dump.sql

# 2. 转换并导入（需要手动调整 SQL 语法）
# PostgreSQL 和 SQLite 的 SQL 语法有差异，需要手动调整
```

## 📊 性能对比

| 特性 | SQLite | PostgreSQL |
|------|--------|------------|
| 启动时间 | < 1ms | ~100ms |
| 插入速度（1万条） | ~2秒 | ~3秒 |
| 查询速度 | 快 | 极快 |
| 并发写入 | 不支持 | 支持 |
| 最大数据量 | ~100万条 | 无限制 |
| 内存占用 | ~10MB | ~50MB |

## 🛠️ 故障排查

### SQLite

**问题：数据库文件锁定**
```bash
# 检查是否有其他进程占用
lsof ~/.skills-gui/skills.db

# 强制关闭
rm ~/.skills-gui/skills.db-journal
```

**问题：文件权限错误**
```bash
# 修复权限
chmod 644 ~/.skills-gui/skills.db
```

### PostgreSQL

**问题：连接失败**
```bash
# 检查服务状态
pg_isready

# 重启服务
brew services restart postgresql@14  # macOS
sudo systemctl restart postgresql    # Linux
```

**问题：认证失败**
```sql
-- 修改密码
ALTER USER postgres PASSWORD 'new_password';
```

## 🔐 安全建议

1. **不要提交 .env 文件**到版本控制
2. **使用强密码**（PostgreSQL）
3. **定期备份数据库**
4. **生产环境使用 PostgreSQL**
5. **限制数据库访问权限**

## 📝 备份与恢复

### SQLite

**备份**:
```bash
cp ~/.skills-gui/skills.db ~/backup/skills-$(date +%Y%m%d).db
```

**恢复**:
```bash
cp ~/backup/skills-20260210.db ~/.skills-gui/skills.db
```

### PostgreSQL

**备份**:
```bash
pg_dump -U postgres skills_db > backup.sql
```

**恢复**:
```bash
psql -U postgres skills_db < backup.sql
```

## 🎓 最佳实践

1. **个人使用**：使用 SQLite，零配置，简单快速
2. **团队协作**：使用 PostgreSQL，支持并发和大数据
3. **定期备份**：无论哪种数据库，都要定期备份
4. **监控性能**：数据量超过 50 万条时考虑优化
5. **索引优化**：根据查询模式调整索引

## 📚 相关文档

- [SQLite 官方文档](https://www.sqlite.org/docs.html)
- [PostgreSQL 官方文档](https://www.postgresql.org/docs/)
- [better-sqlite3 文档](https://github.com/WiseLibs/better-sqlite3/wiki)
- [node-postgres 文档](https://node-postgres.com/)
