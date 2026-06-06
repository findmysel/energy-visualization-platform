# 能源数据可视化平台

一个基于 Vue 3 + Node.js + MySQL 的能源数据可视化和分析平台，集成了智谱AI GLM-4大语言模型。

## 📋 快速开始

### 前置要求

- **Node.js** v18.19.0 或更高版本
- **MySQL** 8.0+ （可选，无MySQL时自动使用内存模式）

### 部署步骤

#### 1. 安装 Node.js

如果未安装，请从 [Node.js官网](https://nodejs.org/) 下载并安装。

#### 2. 安装依赖（首次部署）

```bash
# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

#### 3. 配置环境变量

编辑 `backend/.env` 文件，配置数据库和API密钥：

```env
# 数据库配置
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=123456
DB_NAME=energy_data
DB_PORT=3306

# LLM配置
LLM_PROVIDER=glm-4
LLM_API_KEY=your_api_key_here
OFFLINE_MODE=false
```

#### 4. 初始化数据库（如果使用MySQL）

**Windows系统**：
```bash
# 双击运行
setup-database.bat
```

**或手动执行**：
```bash
cd backend
node scripts/init-database.js
node scripts/reseed-data.js
```

#### 5. 启动项目

**Windows系统**：
```bash
# 双击运行
start_project.bat
```

**或手动启动**：
```bash
# 终端1 - 启动后端
cd backend
npm start

# 终端2 - 启动前端
cd frontend
npm run dev
```

#### 6. 访问系统

打开浏览器访问：http://localhost:5173

**默认账号**：
- 用户名：`admin`
- 密码：`123456`

## 📚 详细文档

- [部署指南_完整版.md](部署指南_完整版.md) - 完整的部署和配置说明
- [部署指南_快速版.md](部署指南_快速版.md) - 快速部署指南

## 🔧 常见问题

### Q: 提示 "Table doesn't exist" 错误

**解决方案**：运行数据库初始化脚本
```bash
cd backend
node scripts/init-database.js
```

### Q: MySQL连接失败

**解决方案**：
1. 检查MySQL服务是否启动：`net start MySQL80`
2. 检查 `.env` 文件中的密码配置
3. 或设置 `OFFLINE_MODE=true` 使用内存模式

### Q: 端口被占用

**解决方案**：
- 后端端口（3000）：修改 `backend/server.js` 中的 `PORT`
- 前端端口（5173）：修改 `frontend/vite.config.mjs` 中的 `server.port`

## 🎯 核心功能

- ✅ 能源数据可视化（趋势图、饼图、地图）
- ✅ 多维度数据筛选（地区、能源类型、时间范围）
- ✅ AI智能分析助手（GLM-4集成）
- ✅ 数据预测和预警
- ✅ 用户权限管理
- ✅ 数据分页和导出
- ✅ 响应式设计

## 🛠️ 技术栈

### 前端
- Vue 3
- Vite
- Tailwind CSS
- ECharts
- Axios

### 后端
- Node.js
- Express
- MySQL
- JWT认证
- Winston日志

### AI集成
- 智谱AI GLM-4
- 支持OpenAI兼容接口

## 📁 项目结构

```
energy-visualization-platform/
├── backend/                 # 后端代码
│   ├── services/           # LLM服务
│   ├── scripts/            # 数据库脚本
│   │   ├── init-database.js    # 数据库初始化
│   │   └── reseed-data.js      # 数据生成
│   ├── utils/              # 工具函数
│   ├── .env                # 环境配置
│   └── server.js           # 主服务器
├── frontend/               # 前端代码
│   ├── src/
│   │   ├── views/         # 页面组件
│   │   ├── components/    # 通用组件
│   │   └── router/        # 路由配置
│   └── vite.config.mjs
├── setup-database.bat      # 数据库初始化脚本
├── start_project.bat       # 一键启动脚本
└── README.md              # 本文档
```

## 📊 数据说明

- **数据量**：7500条测试数据
- **时间跨度**：约1.5年
- **覆盖地区**：全国34个省级行政区
- **能源类型**：电力、天然气、煤炭、石油
- **季节性**：冬季和夏季消耗量较高

## 🔐 安全说明

- 默认密码仅用于测试，生产环境请修改
- API密钥请妥善保管，不要提交到版本控制
- 建议启用HTTPS和更强的JWT密钥

## 📝 维护

### 重新生成数据
```bash
cd backend
node scripts/reseed-data.js
```

### 备份数据库
```bash
mysqldump -u root -p energy_data > backup.sql
```

### 恢复数据库
```bash
mysql -u root -p energy_data < backup.sql
```

## 📄 许可证

本项目仅供学习和研究使用。

---

*最后更新：2026年5月*
