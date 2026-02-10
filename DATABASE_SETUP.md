# 数据库设置指南

本项目使用 PostgreSQL 数据库存储技能数据，实现去重和本地缓存功能。

## 前置要求

1. 安装 PostgreSQL 数据库（推荐版本 14 或更高）
   - Windows: 从 [PostgreSQL官网](https://www.postgresql.org/download/windows/) 下载安装
   - macOS: `brew install postgresql@14`
   - Linux: `sudo apt-get install postgresql-14`

2. 启动 PostgreSQL 服务
   - Windows: 通过服务管理器或 `pg_ctl start`
   - macOS: `brew services start postgresql@14`
   - Linux: `sudo systemctl start postgresql`

## 数据库配置

### 1. 创建数据库

```bash
# 以 postgres 用户登录
psql -U postgres

# 创建数据库
CREATE DATABASE skills_db;

# 创建用户（可选，如果不想使用默认的 postgres 用户）
CREATE USER skills_user WITH PASSWORD 'your_password';

# 授予权限
GRANT ALL PRIVILEGES ON DATABASE skills_db TO skills_user;

# 退出
\q
```

### 2. 配置环境变量

在项目根目录创建 `.env` 文件（参考 `.env.example`）：

```env
# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_NAME=skills_db
DB_USER=postgres
DB_PASSWORD=postgres

# API配置
SKILLS_API_URL=http://127.0.0.1:5612/business/invoke
```

**注意**: `.env` 文件包含敏感信息，已被加入 `.gitignore`，请勿提交到版本控制。

### 3. 安装依赖

```bash
npm install
```

这将自动安装以下数据库相关依赖：
- `pg` - PostgreSQL 客户端
- `axios` - HTTP 客户端
- `dotenv` - 环境变量加载
- `@types/pg` - TypeScript 类型定义

## 数据库架构

### skills 表结构

| 字段 | 类型 | 说明 |
|------|------|------|
| id | VARCHAR(500) PRIMARY KEY | 技能唯一标识符（自动去重） |
| name | VARCHAR(255) | 技能名称 |
| description | TEXT | 技能描述 |
| author | VARCHAR(255) | 作者名称 |
| author_avatar | TEXT | 作者头像URL |
| branch | VARCHAR(100) | Git分支 |
| forks | INTEGER | Fork数量 |
| github_url | TEXT | GitHub仓库URL |
| path | TEXT | 文件路径 |
| stars | INTEGER | Star数量 |
| updated_at | BIGINT | 更新时间戳 |
| created_at | TIMESTAMP | 数据库记录创建时间 |
| last_synced_at | TIMESTAMP | 最后同步时间 |

### 索引

- `idx_skills_author` - 按作者搜索优化
- `idx_skills_name` - 按名称搜索优化
- `idx_skills_stars` - 按星数排序优化
- `idx_skills_updated_at` - 按更新时间排序优化

## 使用方法

### 1. 启动应用

```bash
npm run dev
```

应用启动时会自动：
- 连接到 PostgreSQL 数据库
- 创建必要的表和索引（如果不存在）

### 2. 同步数据

在应用中，你可以通过以下方式同步技能数据：

```typescript
// 同步搜索结果到数据库（自动去重）
const result = await window.electronAPI.skills.sync({
  search: 'react',        // 搜索关键词
  sortBy: 'stars',        // 排序方式: 'stars' | 'forks' | 'updated_at'
  maxPages: 10           // 最多获取页数
})

console.log(`同步完成: ${result.data.inserted} 条新增, ${result.data.updated} 条更新`)
```

### 3. 从数据库搜索

```typescript
// 从本地数据库搜索（更快，支持离线）
const result = await window.electronAPI.skills.searchDb({
  search: 'react',
  sortBy: 'stars',
  page: 1,
  limit: 12
})

console.log(`找到 ${result.data.pagination.total} 条结果`)
console.log(result.data.skills)
```

### 4. 查看统计信息

```typescript
const stats = await window.electronAPI.skills.stats()
console.log(`数据库中共有 ${stats.data.totalSkills} 个技能`)
console.log(`来自 ${stats.data.totalAuthors} 个作者`)
console.log(`最后同步时间: ${stats.data.lastSyncedAt}`)
```

## 数据去重机制

系统使用技能的 `id` 字段作为主键实现自动去重：

1. **插入时去重**: 使用 PostgreSQL 的 `ON CONFLICT DO UPDATE` 语法
2. **更新策略**:
   - 如果技能已存在（相同id），则更新所有字段和 `last_synced_at`
   - 如果技能不存在，则插入新记录
3. **返回统计**: 每次同步会返回新增和更新的记录数

## 故障排查

### 连接失败

如果遇到数据库连接失败：

1. 检查 PostgreSQL 服务是否运行
   ```bash
   # Windows
   sc query postgresql-x64-14

   # macOS/Linux
   pg_isready
   ```

2. 检查 `.env` 配置是否正确

3. 测试数据库连接
   ```bash
   psql -h localhost -U postgres -d skills_db
   ```

### 表已存在错误

如果需要重置数据库：

```sql
-- 删除表（会丢失所有数据！）
DROP TABLE IF EXISTS skills;

-- 然后重启应用，表会自动重新创建
```

### 性能优化

如果数据量很大（>10万条）：

1. 增加 PostgreSQL 内存配置
2. 考虑添加全文搜索索引
3. 使用分页查询，避免一次加载太多数据

## API 接口说明

API 地址可在 `.env` 中配置，默认为 `http://127.0.0.1:5612/business/invoke`

请求格式：
```json
{
  "group": "skillsmp",
  "action": "getSkills",
  "params": {
    "page": 1,
    "limit": 12,
    "sortBy": "stars",
    "search": "react"
  }
}
```

响应格式参考 `search_skills.json` 文件。

## 开发建议

1. **定期同步**: 建议每天同步一次最新数据
2. **备份数据**: 定期备份 PostgreSQL 数据库
3. **监控性能**: 关注数据库查询性能，必要时优化索引
4. **安全性**: 生产环境请使用强密码，并限制数据库访问权限
