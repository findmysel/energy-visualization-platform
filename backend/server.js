// 导入依赖
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');
const winston = require('winston');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config();

// 导入预测和预警工具
const {
  generatePredictions,
  calculateConfidenceInterval
} = require('./utils/prediction-utils');
const {
  calculateThresholds,
  detectWarnings,
  batchDetectWarnings,
  calculateWarningStats
} = require('./utils/warning-utils');

// 导入LLM服务
const { createLLMService } = require('./services/llm-service');

const app = express();

// 定义全局logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss'
    }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// 全局异常捕获
process.on('uncaughtException', (err) => {
  logger.error('未捕获异常:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('未处理的Promise拒绝:', reason);
});

// 允许跨域访问
app.use(helmet({
  contentSecurityPolicy: false,
  frameguard: false
}));
app.use(cors());
app.use(express.json());

// 静态资源配置
const publicDir = path.resolve(__dirname, '../frontend/public');
const distDir = path.resolve(__dirname, '../frontend/dist');
const publicPath = fs.existsSync(publicDir) ? publicDir : distDir;
app.use(express.static(publicPath));

// 数据库配置 (已改为 MySQL)
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '123456',
  database: process.env.DB_NAME || 'energy_data',
  port: parseInt(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 20,
  queueLimit: 0
};

let pool;
let dbConnected = false;
let memoryCache = {
  users: [],
  energyData: [],
  dataSources: []
};

// 初始化数据库连接池
async function initDatabase() {
  if (process.env.OFFLINE_MODE === 'true') {
    logger.warn('强制启用内存缓存脱机模式 (OFFLINE_MODE 探测拦截)');
    initMemoryCache();
    return;
  }
  try {
    logger.info('尝试连接 MySQL 数据库:', {
      host: dbConfig.host,
      port: dbConfig.port,
      database: dbConfig.database,
      user: dbConfig.user
    });

    pool = mysql.createPool(dbConfig);

    // 测试连接
    const connection = await pool.getConnection();
    await connection.query('SELECT 1');
    connection.release();

    dbConnected = true;
    logger.info('MySQL 数据库连接成功');

    // 初始化表结构
    await createTables();

    // 初始化数据
    await insertSampleData();

    // 自动刷新过旧数据时间戳以保证前端持续有数据
    const [latest] = await pool.query('SELECT MAX(timestamp) as max_timestamp FROM energy_data');
    if (latest[0] && latest[0].max_timestamp) {
      const maxDate = new Date(latest[0].max_timestamp);
      const now = new Date();
      // 如果最新数据超过 24 小时前，则刷新数据时间
      if (now - maxDate > 24 * 60 * 60 * 1000) {
        logger.info('检测到数据库中的数据时间过于陈旧，正在自动刷新时间戳...');
        await pool.query('UPDATE energy_data SET timestamp = DATE_SUB(NOW(), INTERVAL FLOOR(RAND() * 25) DAY)');
        logger.info('数据时间戳已自动刷新，已更新至近 25 天内。');
      }
    }

    startDatabaseHeartbeat();

  } catch (error) {
    logger.error('MySQL 数据库初始化失败:', error.message);
    dbConnected = false;
    logger.warn('启用内存缓存模式');
    initMemoryCache();
  }
}

// 数据库心跳检测
function startDatabaseHeartbeat() {
  setInterval(async () => {
    if (!pool) return;
    try {
      const connection = await pool.getConnection();
      await connection.query('SELECT 1');
      connection.release();
      if (!dbConnected) {
        logger.info('MySQL 数据库连接已恢复');
        dbConnected = true;
      }
    } catch (err) {
      if (dbConnected) {
        logger.error('MySQL 数据库心跳检测失败:', err.message);
        dbConnected = false;
      }
    }
  }, 60000);
}

// 初始化内存缓存
function initMemoryCache() {
  const hashedPassword = bcrypt.hashSync('123456', 10);

  memoryCache.users = [
    { id: 1, username: 'admin', password: hashedPassword, role: 'admin', created_at: new Date() }
  ];

  memoryCache.dataSources = [
    { id: 1, source_name: '国家电网', source_type: 'grid', credibility: 98, data_format: 'JSON' },
    { id: 2, source_name: '城市燃气集团', source_type: 'gas', credibility: 95, data_format: 'CSV' },
    { id: 3, source_name: '环境监测中心', source_type: 'sensor', credibility: 92, data_format: 'API' }
  ];

  const regions = [
    '北京市', '天津市', '河北省', '山西省', '内蒙古自治区',
    '辽宁省', '吉林省', '黑龙江省', '上海市', '江苏省',
    '浙江省', '安徽省', '福建省', '江西省', '山东省',
    '河南省', '湖北省', '湖南省', '广东省', '广西壮族自治区',
    '海南省', '重庆市', '四川省', '贵州省', '云南省',
    '西藏自治区', '陕西省', '甘肃省', '青海省', '宁夏回族自治区',
    '新疆维吾尔自治区', '香港特别行政区', '澳门特别行政区', '台湾省'
  ];
  memoryCache.energyData = [];

  for (let i = 0; i < 600; i++) {
    const sourceIdx = Math.floor(Math.random() * memoryCache.dataSources.length);
    memoryCache.energyData.push({
      id: i + 1,
      region: regions[i % regions.length],
      timestamp: new Date(Date.now() - Math.random() * 30 * 24 * 3600000),
      energy_type: ['电力', '天然气'][i % 2],
      consumption_value: (Math.random() * 1000 + 500).toFixed(2),
      unit: i % 2 === 0 ? 'kWh' : 'm³',
      source_id: memoryCache.dataSources[sourceIdx].id
    });
  }
}

// 创建数据库表 (MySQL 语法)
async function createTables() {
  try {
    // 用户表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) COMMENT '用户表'
    `);

    // 数据源表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS data_sources (
        id INT AUTO_INCREMENT PRIMARY KEY,
        source_name VARCHAR(100) NOT NULL,
        source_type VARCHAR(50),
        credibility INTEGER DEFAULT 80,
        data_format VARCHAR(20) DEFAULT 'JSON',
        update_frequency VARCHAR(20) DEFAULT 'daily',
        last_update DATETIME DEFAULT CURRENT_TIMESTAMP
      ) COMMENT '数据源信息表'
    `);

    // 能源数据表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS energy_data (
        id INT AUTO_INCREMENT PRIMARY KEY,
        region VARCHAR(100) NOT NULL,
        timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        energy_type VARCHAR(50) NOT NULL DEFAULT '电力',
        consumption_value DECIMAL(10,2) NOT NULL DEFAULT 0,
        unit VARCHAR(20) DEFAULT 'kWh',
        source_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) COMMENT '能源数据表'
    `);

    // 创建索引 (MySQL 语法)
    const [indexes] = await pool.query("SHOW INDEX FROM energy_data");
    const indexNames = indexes.map(i => i.Key_name);

    if (!indexNames.includes('idx_energy_data_region')) {
      await pool.query(`CREATE INDEX idx_energy_data_region ON energy_data(region)`);
    }
    if (!indexNames.includes('idx_energy_data_timestamp')) {
      await pool.query(`CREATE INDEX idx_energy_data_timestamp ON energy_data(timestamp)`);
    }
    if (!indexNames.includes('idx_energy_data_source_id')) {
      await pool.query(`CREATE INDEX idx_energy_data_source_id ON energy_data(source_id)`);
    }

    logger.info('MySQL 数据库表结构初始化完成');
  } catch (error) {
    logger.error('创建数据库表失败:', error.message);
    throw error;
  }
}

// 插入示例数据
async function insertSampleData() {
  try {
    // 管理员
    const [users] = await pool.query('SELECT id FROM users WHERE username = ?', ['admin']);
    if (users.length === 0) {
      const hashedPassword = bcrypt.hashSync('123456', 10);
      await pool.query(
        'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
        ['admin', hashedPassword, 'admin']
      );
    }

    // 数据源
    const sources = [
      { name: '国家电网', type: 'grid', cred: 98, fmt: 'API' },
      { name: '城市燃气集团', type: 'gas', cred: 95, fmt: 'CSV' },
      { name: '环境监测中心', type: 'sensor', cred: 90, fmt: 'JSON' }
    ];

    const sourceIds = [];
    for (const src of sources) {
      const [existing] = await pool.query('SELECT id FROM data_sources WHERE source_name = ?', [src.name]);
      if (existing.length === 0) {
        const [result] = await pool.query(
          'INSERT INTO data_sources (source_name, source_type, credibility, data_format) VALUES (?, ?, ?, ?)',
          [src.name, src.type, src.cred, src.fmt]
        );
        sourceIds.push(result.insertId);
      } else {
        sourceIds.push(existing[0].id);
      }
    }

    // 能源数据
    const [dataCount] = await pool.query('SELECT COUNT(*) as count FROM energy_data');
    if (dataCount[0].count < 34 && sourceIds.length > 0) {
      const regions = [
        '北京市', '天津市', '河北省', '山西省', '内蒙古自治区',
        '辽宁省', '吉林省', '黑龙江省', '上海市', '江苏省',
        '浙江省', '安徽省', '福建省', '江西省', '山东省',
        '河南省', '湖北省', '湖南省', '广东省', '广西壮族自治区',
        '海南省', '重庆市', '四川省', '贵州省', '云南省',
        '西藏自治区', '陕西省', '甘肃省', '青海省', '宁夏回族自治区',
        '新疆维吾尔自治区', '香港特别行政区', '澳门特别行政区', '台湾省'
      ];
      const types = ['电力', '天然气', '煤炭', '石油'];

      for (let i = 0; i < 600; i++) {
        const region = regions[i % regions.length];
        const type = types[i % types.length];
        const val = (Math.random() * 2000 + 500).toFixed(2);
        const sourceId = sourceIds[i % sourceIds.length];
        const time = new Date(Date.now() - Math.random() * 30 * 24 * 3600000);

        await pool.query(
          'INSERT INTO energy_data (region, timestamp, energy_type, consumption_value, unit, source_id) VALUES (?, ?, ?, ?, ?, ?)',
          [region, time, type, val, type === '电力' ? 'kWh' : 'm³', sourceId]
        );
      }
      logger.info('MySQL 示例数据插入完成');
    }
  } catch (error) {
    logger.error('插入示例数据失败:', error.message);
  }
}

// 数据库操作包装
async function executeQuery(query, params = []) {
  if (!dbConnected) {
    return { success: false, error: '数据库未连接' };
  }
  try {
    const [rows] = await pool.query(query, params);
    return { success: true, data: { rows } };
  } catch (error) {
    logger.error('查询失败:', error.message);
    return { success: false, error: error.message };
  }
}

// JWT中间件
const JWT_SECRET = process.env.JWT_SECRET || 'energy_secret_key_2025';
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: '未授权' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: '令牌无效' });
    req.user = user;
    next();
  });
}

// 模拟 AI 逻辑 (脱机运行支持)
function getMockAIResponse(question, context) {
  const q = question.toLowerCase();
  let response = "根据当前的能源消耗数据分析：\n\n";

  if (q.includes('建议') || q.includes('优化')) {
    response += "1. **峰谷电价利用**：建议在凌晨 0-6 点进行大功率设备运行，可降低约 20% 的电费成本。\n";
    response += "2. **设备更新**：监测发现部分区域能耗异常，建议检查老旧变压器或空调系统。\n";
    response += "3. **区域调控**：目前某些行政区能效比低于平均水平，建议加强节能宣传。";
  } else if (q.includes('预测') || q.includes('趋势')) {
    response += "基于过去 30 天的移动平均算法预测：\n";
    response += "- 未来 7 天能源需求将增长约 5.4%，主要受近期气温调节需求影响。\n";
    response += "- 建议电力储备增加 10% 以应对可能出现的负荷高峰。";
  } else if (q.includes('分析') || q.includes('数据')) {
    response += "当前数据汇总分析：\n";
    response += "- 核心能耗区域集中在核心商务区，占总消耗的 45%。\n";
    response += "- 天然气使用量在非采暖季表现平稳。";
  } else {
    response = "您好！我是能源数据助手。目前处于脱机模式，我可以为您提供基于本地数据的分析、预警建议和能耗趋势预测。您可以尝试询问“如何优化能耗”或“预测下周能耗”。";
  }

  return response;
}

// API路由
// 1. 登录
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;

  if (dbConnected) {
    const result = await executeQuery('SELECT * FROM users WHERE username = ?', [username]);
    if (result.success && result.data.rows.length > 0) {
      const user = result.data.rows[0];
      if (await bcrypt.compare(password, user.password)) {
        const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
        return res.json({ success: true, token, user: { id: user.id, username: user.username, role: user.role } });
      }
    }
  } else {
    // 内存模式
    const user = memoryCache.users.find(u => u.username === username);
    if (user && await bcrypt.compare(password, user.password)) {
      const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
      return res.json({ success: true, token, user: { id: user.id, username: user.username, role: user.role } });
    }
  }
  res.status(401).json({ error: '用户名或密码错误' });
});

// 2. 获取能源数据（核心修复：关联查询）
app.get('/api/data/energy', authenticateToken, async (req, res) => {
  try {
    const { region, timeRange, energyType } = req.query;

    if (dbConnected) {
      let query = `
        SELECT 
          e.id,
          e.region,
          e.timestamp,
          e.energy_type,
          e.consumption_value,
          e.unit,
          e.created_at,
          ds.id as source_id,
          ds.source_name,
          ds.source_type,
          ds.credibility,
          ds.data_format,
          ds.update_frequency
        FROM energy_data e
        LEFT JOIN data_sources ds ON e.source_id = ds.id
        WHERE 1=1
      `;
      const params = [];

      if (region && region !== 'all') {
        query += ` AND e.region = ?`;
        params.push(region);
      }

      if (energyType && energyType !== 'all') {
        query += ` AND e.energy_type = ?`;
        params.push(energyType);
      }

      if (timeRange) {
        const now = new Date();
        let days = 30;
        if (timeRange === '7d') days = 7;
        if (timeRange === '90d') days = 90;
        if (timeRange === '1y') days = 365;
        const startDate = new Date(now - days * 24 * 3600 * 1000);
        query += ` AND e.timestamp >= ?`;
        params.push(startDate);
      }

      query += ` ORDER BY e.timestamp DESC LIMIT 1000`;

      const result = await executeQuery(query, params);

      if (!result.success) throw new Error(result.error);

      // 格式化数据，确保数值类型正确
      const formattedData = result.data.rows.map(row => ({
        ...row,
        consumption_value: parseFloat(row.consumption_value),
        credibility: parseInt(row.credibility || 80),
        source_name: row.source_name || '未知来源'
      }));

      // 构建统计信息
      const chartData = formattedData.map(item => ({
        id: item.id,
        region: item.region,
        timestamp: item.timestamp,
        energyType: item.energy_type,
        value: item.consumption_value,
        unit: item.unit,
        sourceName: item.source_name,
        credibility: item.credibility,
        sourceType: item.source_type
      }));

      res.json({
        success: true,
        data: {
          raw: formattedData,
          chart: chartData
        }
      });

    } else {
      // 内存模式兜底
      let data = memoryCache.energyData.map(d => {
        const src = memoryCache.dataSources.find(s => s.id === d.source_id) || memoryCache.dataSources[0];
        return {
          ...d,
          source_name: src.source_name,
          source_type: src.source_type,
          credibility: src.credibility,
          data_format: src.data_format
        };
      });

      if (region && region !== 'all') data = data.filter(d => d.region === region);
      if (energyType && energyType !== 'all') data = data.filter(d => d.energy_type === energyType);

      if (timeRange) {
        const now = new Date();
        let days = 30;
        if (timeRange === '7d') days = 7;
        if (timeRange === '90d') days = 90;
        if (timeRange === '1y') days = 365;
        const startDate = new Date(now - days * 24 * 3600 * 1000);
        data = data.filter(d => new Date(d.timestamp) >= startDate);
      }

      data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      data = data.slice(0, 1000);

      res.json({
        success: true,
        data: {
          raw: data,
          chart: data.map(item => ({
            id: item.id,
            region: item.region,
            timestamp: item.timestamp,
            energyType: item.energy_type,
            value: parseFloat(item.consumption_value),
            unit: item.unit,
            sourceName: item.source_name,
            credibility: item.credibility
          }))
        }
      });
    }
  } catch (error) {
    logger.error('获取能源数据失败:', error);
    res.status(500).json({ success: false, error: '获取数据失败' });
  }
});

// 2.5 获取模拟天气和电价数据 (脱机运行支持)
app.get('/api/data/mock-info', (req, res) => {
  res.json({
    success: true,
    weather: {
      location: '北京',
      temp: '22',
      condition: '晴',
      humidity: '45%'
    },
    electricityPrice: {
      peak: '0.85',
      valley: '0.35',
      unit: 'CNY/kWh'
    }
  });
});
// 3. AI查询 (支持真实LLM API和模拟响应)
app.post('/api/ai/query', authenticateToken, async (req, res) => {
  try {
    const { question, context } = req.body;

    // 检查是否配置了LLM API
    const llmProvider = process.env.LLM_PROVIDER;
    const llmApiKey = process.env.LLM_API_KEY;
    const offlineMode = process.env.OFFLINE_MODE === 'true';

    // 如果在离线模式或未配置API，使用模拟响应
    if (offlineMode || !llmProvider || !llmApiKey) {
      if (offlineMode) {
        logger.info('AI查询: 离线模式，使用模拟响应');
      } else {
        logger.info('AI查询: 未配置LLM API，使用模拟响应');
      }
      const mockResponse = getMockAIResponse(question, context);
      return res.json({ 
        success: true, 
        response: mockResponse, 
        is_mock: true,
        provider: 'mock'
      });
    }

    // 尝试调用真实的LLM API
    try {
      const llmService = createLLMService({
        provider: llmProvider,
        apiKey: llmApiKey,
        baseURL: process.env.LLM_BASE_URL,
        timeout: 30000
      });

      logger.info(`AI查询: 调用${llmProvider} API`, { 
        question: question.substring(0, 50) + '...' 
      });

      const aiResponse = await llmService.query(question, context);

      logger.info(`AI查询成功: ${llmProvider}`, { 
        responseLength: aiResponse.length 
      });

      return res.json({
        success: true,
        response: aiResponse,
        is_mock: false,
        provider: llmProvider
      });

    } catch (apiError) {
      // API调用失败，降级到模拟响应
      logger.warn(`AI查询: ${llmProvider} API调用失败，降级到模拟响应`, {
        error: apiError.message
      });

      const mockResponse = getMockAIResponse(question, context);
      return res.json({
        success: true,
        response: mockResponse,
        is_mock: true,
        provider: 'mock',
        fallback_reason: apiError.message
      });
    }

  } catch (error) {
    logger.error('AI查询失败:', error);
    res.status(500).json({ success: false, error: 'AI服务暂时不可用' });
  }
});

// 4. 用户列表(管理员)
app.get('/api/users', authenticateToken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '权限不足' });

  if (dbConnected) {
    const result = await executeQuery('SELECT id, username, role, created_at FROM users ORDER BY id DESC');
    res.json({ success: true, users: result.data.rows });
  } else {
    res.json({ success: true, users: memoryCache.users });
  }
});

// 5. 注册用户
app.post('/api/auth/register', async (req, res) => {
  const { username, password, role } = req.body;
  const hashed = bcrypt.hashSync(password, 10);

  if (dbConnected) {
    try {
      const [result] = await pool.query(
        'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
        [username, hashed, role || 'user']
      );
      const [user] = await pool.query('SELECT id, username, role FROM users WHERE id = ?', [result.insertId]);
      const token = jwt.sign({ id: user[0].id, username: user[0].username, role: user[0].role }, JWT_SECRET);
      res.json({ success: true, token, user: user[0] });
    } catch (e) {
      res.status(400).json({ error: '用户已存在或注册失败' });
    }
  } else {
    // 内存模式简单注册
    if (memoryCache.users.find(u => u.username === username)) {
      return res.status(400).json({ error: '用户已存在' });
    }
    const newUser = { id: Date.now(), username, password: hashed, role: role || 'user', created_at: new Date() };
    memoryCache.users.push(newUser);
    const token = jwt.sign({ id: newUser.id, username: newUser.username, role: newUser.role }, JWT_SECRET);
    res.json({ success: true, token, user: { id: newUser.id, username, role: newUser.role } });
  }
});

// 6. 预测数据接口
app.get('/api/predictions/:region', authenticateToken, async (req, res) => {
  try {
    const { region } = req.params;
    const { method = 'ma', periods = 7 } = req.query;

    // 获取历史数据
    let historicalData = [];

    if (dbConnected) {
      const query = `
        SELECT timestamp, consumption_value as value
        FROM energy_data
        WHERE region = ?
        ORDER BY timestamp ASC
        LIMIT 30
      `;
      const result = await executeQuery(query, [region]);
      if (result.success) {
        historicalData = result.data.rows.map(row => ({
          timestamp: row.timestamp,
          value: parseFloat(row.value)
        }));
      }
    } else {
      historicalData = memoryCache.energyData
        .filter(d => d.region === region)
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
        .slice(-30)
        .map(d => ({
          timestamp: d.timestamp,
          value: parseFloat(d.consumption_value)
        }));
    }

    if (historicalData.length === 0) {
      return res.status(404).json({ success: false, error: '未找到该区域的历史数据' });
    }

    // 生成预测
    const predictions = generatePredictions(historicalData, method, parseInt(periods));
    const predictionsWithCI = calculateConfidenceInterval(historicalData, predictions);

    res.json({
      success: true,
      data: {
        region,
        method,
        periods: parseInt(periods),
        historical: historicalData,
        predictions: predictionsWithCI
      }
    });

  } catch (error) {
    logger.error('预测数据生成失败:', error);
    res.status(500).json({ success: false, error: '预测失败' });
  }
});

// 7. 预警数据接口
app.get('/api/warnings', authenticateToken, async (req, res) => {
  try {
    let regionsData = [];

    if (dbConnected) {
      // 获取每个区域的最新数据和平均值
      const query = `
        SELECT 
          region,
          MAX(timestamp) as latest_timestamp,
          AVG(consumption_value) as avg_value
        FROM energy_data
        GROUP BY region
      `;
      const avgResult = await executeQuery(query);

      if (avgResult.success) {
        for (const row of avgResult.data.rows) {
          // 获取最新值
          const latestQuery = `
            SELECT consumption_value
            FROM energy_data
            WHERE region = ? AND timestamp = ?
            LIMIT 1
          `;
          const latestResult = await executeQuery(latestQuery, [row.region, row.latest_timestamp]);

          if (latestResult.success && latestResult.data.rows.length > 0) {
            regionsData.push({
              region: row.region,
              value: parseFloat(latestResult.data.rows[0].consumption_value),
              avgValue: parseFloat(row.avg_value)
            });
          }
        }
      }
    } else {
      // 内存模式
      const regionMap = new Map();
      memoryCache.energyData.forEach(d => {
        if (!regionMap.has(d.region)) {
          regionMap.set(d.region, []);
        }
        regionMap.get(d.region).push(d);
      });

      regionMap.forEach((records, region) => {
        const values = records.map(r => parseFloat(r.consumption_value));
        const avgValue = values.reduce((a, b) => a + b, 0) / values.length;
        
        records.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        const latestValue = parseFloat(records[records.length - 1].consumption_value);
        regionsData.push({ region, value: latestValue, avgValue });
      });
    }

    // 计算预警
    const regionsWithWarnings = regionsData.map(data => {
      const thresholds = calculateThresholds([{ value: data.avgValue }]);
      const warning = detectWarnings(data.value, thresholds);
      return {
        ...data,
        warning
      };
    });

    const stats = calculateWarningStats(regionsWithWarnings);

    res.json({
      success: true,
      data: {
        regions: regionsWithWarnings,
        stats
      }
    });

  } catch (error) {
    logger.error('预警数据获取失败:', error);
    res.status(500).json({ success: false, error: '获取预警失败' });
  }
});

// 8. 统计数据接口（含阈值）
app.get('/api/data/stats', authenticateToken, async (req, res) => {
  try {
    const { region } = req.query;
    let historicalData = [];

    if (dbConnected) {
      let query = 'SELECT consumption_value as value FROM energy_data';
      const params = [];

      if (region && region !== 'all') {
        query += ' WHERE region = ?';
        params.push(region);
      }

      query += ' ORDER BY timestamp DESC LIMIT 100';
      const result = await executeQuery(query, params);

      if (result.success) {
        historicalData = result.data.rows.map(row => ({
          value: parseFloat(row.value)
        }));
      }
    } else {
      let data = [...memoryCache.energyData];
      if (region && region !== 'all') {
        data = data.filter(d => d.region === region);
      }
      data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      historicalData = data.slice(0, 100).map(d => ({
        value: parseFloat(d.consumption_value)
      }));
    }

    const thresholds = calculateThresholds(historicalData);
    const values = historicalData.map(d => d.value);
    const total = values.reduce((a, b) => a + b, 0);

    res.json({
      success: true,
      data: {
        count: values.length,
        total,
        average: thresholds.mean,
        stdDev: thresholds.stdDev,
        min: Math.min(...values),
        max: Math.max(...values),
        thresholds: {
          warning: thresholds.warningThreshold,
          critical: thresholds.criticalThreshold
        }
      }
    });

  } catch (error) {
    logger.error('统计数据获取失败:', error);
    res.status(500).json({ success: false, error: '获取统计失败' });
  }
});

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: dbConnected ? 'healthy' : 'degraded', database: dbConnected });
});

// 前端路由处理
app.get('*', (req, res) => {
  const filePath = path.join(publicPath, req.path);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    res.sendFile(filePath);
  } else {
    res.sendFile(path.join(publicPath, 'index.html'));
  }
});

// 初始化
initDatabase().catch(err => logger.error('Init failed', err));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Database status: ${dbConnected ? 'Connected' : 'Memory Mode'}`);
});
