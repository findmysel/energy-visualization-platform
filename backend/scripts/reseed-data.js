/**
 * 能源数据生成脚本
 * 
 * 功能: 生成5000-10000条能源消耗测试数据
 * 时间跨度: 1-2年
 * 数据分布: 34个地区均匀分布
 * 季节性: 冬季(12-2月)和夏季(6-8月)消耗量较高
 * 
 * 使用方法:
 *   node backend/scripts/reseed-data.js
 * 
 * 配置:
 *   TARGET_RECORDS: 目标数据量 (默认7500)
 *   TIME_SPAN_DAYS: 时间跨度天数 (默认547天，约1.5年)
 */

const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456',
    database: process.env.DB_NAME || 'energy_data',
    port: parseInt(process.env.DB_PORT) || 3306
};

const regions = [
    '北京市', '天津市', '河北省', '山西省', '内蒙古自治区',
    '辽宁省', '吉林省', '黑龙江省', '上海市', '江苏省',
    '浙江省', '安徽省', '福建省', '江西省', '山东省',
    '河南省', '湖北省', '湖南省', '广东省', '广西壮族自治区',
    '海南省', '重庆市', '四川省', '贵州省', '云南省',
    '西藏自治区', '陕西省', '甘肃省', '青海省', '宁夏回族自治区',
    '新疆维吾尔自治区', '香港特别行政区', '澳门特别行政区', '台湾省'
];

// 配置参数
const TARGET_RECORDS = 7500;  // 目标数据量 (5000-10000之间)
const TIME_SPAN_DAYS = 547;   // 时间跨度: 547天 ≈ 1.5年

/**
 * 获取不同能源类型的基础消耗值
 * @param {string} energyType - 能源类型
 * @returns {number} - 基础消耗值
 */
function getBaseConsumption(energyType) {
    const baseValues = {
        '电力': 1500,      // kWh
        '天然气': 800,     // m³
        '煤炭': 500,       // 吨
        '石油': 300        // 桶
    };
    return baseValues[energyType] || 1000;
}

/**
 * 获取季节因子
 * 冬季(12-2月)和夏季(6-8月)消耗量较高
 * @param {number} month - 月份 (1-12)
 * @returns {number} - 季节因子 (0.9-1.3)
 */
function getSeasonalFactor(month) {
    // 冬季: 12, 1, 2月 - 因子1.3 (供暖需求)
    if (month === 12 || month === 1 || month === 2) {
        return 1.3;
    }
    // 夏季: 6, 7, 8月 - 因子1.2 (制冷需求)
    if (month >= 6 && month <= 8) {
        return 1.2;
    }
    // 春秋季: 3-5月, 9-11月 - 因子1.0
    return 1.0;
}

/**
 * 生成均匀分布的时间戳
 * @param {number} index - 数据索引
 * @param {number} totalRecords - 总记录数
 * @param {number} timeSpanMs - 时间跨度(毫秒)
 * @returns {Date} - 时间戳
 */
function generateTimestamp(index, totalRecords, timeSpanMs) {
    const now = Date.now();
    const startTime = now - timeSpanMs;
    const interval = timeSpanMs / totalRecords;
    const timestamp = startTime + (index * interval);
    // 添加随机偏移 (±2小时) 使数据更自然
    const randomOffset = (Math.random() - 0.5) * 2 * 3600000;
    return new Date(timestamp + randomOffset);
}

async function reseedData() {
    console.log('========================================');
    console.log('能源数据生成脚本');
    console.log('========================================');
    console.log(`目标数据量: ${TARGET_RECORDS} 条`);
    console.log(`时间跨度: ${TIME_SPAN_DAYS} 天 (约 ${(TIME_SPAN_DAYS / 365).toFixed(1)} 年)`);
    console.log(`覆盖地区: ${regions.length} 个`);
    console.log('========================================\n');

    try {
        const pool = mysql.createPool(dbConfig);

        // 1. 获取数据源 ID
        console.log('步骤 1/4: 检查数据源...');
        const [sources] = await pool.query('SELECT id FROM data_sources');
        if (sources.length === 0) {
            console.error('❌ 错误: 请先运行服务器以初始化数据源。');
            process.exit(1);
        }
        const sourceIds = sources.map(s => s.id);
        console.log(`✅ 找到 ${sourceIds.length} 个数据源\n`);

        // 2. 清空现有统计数据
        console.log('步骤 2/4: 清空现有数据...');
        await pool.query('DELETE FROM energy_data');
        console.log('✅ 已清空现有数据\n');

        // 3. 生成新数据
        console.log('步骤 3/4: 生成新数据...');
        const types = ['电力', '天然气', '煤炭', '石油'];
        const values = [];
        const timeSpanMs = TIME_SPAN_DAYS * 24 * 3600000;

        // 计算每个地区的数据量
        const recordsPerRegion = Math.floor(TARGET_RECORDS / regions.length);
        console.log(`每个地区生成约 ${recordsPerRegion} 条记录`);

        let recordIndex = 0;
        for (let regionIdx = 0; regionIdx < regions.length; regionIdx++) {
            const region = regions[regionIdx];
            
            for (let i = 0; i < recordsPerRegion; i++) {
                // 选择能源类型
                const type = types[Math.floor(Math.random() * types.length)];
                
                // 生成时间戳 (均匀分布)
                const timestamp = generateTimestamp(recordIndex, TARGET_RECORDS, timeSpanMs);
                const month = timestamp.getMonth() + 1;
                
                // 计算消耗值: 基础值 × 季节因子 × 随机因子
                const baseValue = getBaseConsumption(type);
                const seasonalFactor = getSeasonalFactor(month);
                const randomFactor = 0.7 + Math.random() * 0.6; // 0.7-1.3
                const consumptionValue = (baseValue * seasonalFactor * randomFactor).toFixed(2);
                
                // 选择数据源
                const sourceId = sourceIds[Math.floor(Math.random() * sourceIds.length)];
                
                // 确定单位
                const unit = type === '电力' ? 'kWh' : 
                            type === '天然气' ? 'm³' : 
                            type === '煤炭' ? '吨' : '桶';
                
                values.push([region, timestamp, type, consumptionValue, unit, sourceId]);
                recordIndex++;
            }
            
            // 显示进度
            if ((regionIdx + 1) % 10 === 0) {
                console.log(`  进度: ${regionIdx + 1}/${regions.length} 个地区已处理`);
            }
        }

        console.log(`✅ 数据生成完成，共 ${values.length} 条记录\n`);

        // 4. 批量插入数据
        console.log('步骤 4/4: 插入数据到数据库...');
        const batchSize = 500;
        const totalBatches = Math.ceil(values.length / batchSize);
        
        for (let i = 0; i < values.length; i += batchSize) {
            const batch = values.slice(i, i + batchSize);
            await pool.query(
                'INSERT INTO energy_data (region, timestamp, energy_type, consumption_value, unit, source_id) VALUES ?',
                [batch]
            );
            
            const currentBatch = Math.floor(i / batchSize) + 1;
            if (currentBatch % 5 === 0 || currentBatch === totalBatches) {
                console.log(`  进度: ${currentBatch}/${totalBatches} 批次已插入`);
            }
        }

        console.log('\n========================================');
        console.log('✅ 数据重置成功！');
        console.log('========================================');
        console.log(`总记录数: ${values.length} 条`);
        console.log(`覆盖地区: ${regions.length} 个`);
        console.log(`每个地区: 约 ${Math.floor(values.length / regions.length)} 条`);
        console.log(`时间范围: ${TIME_SPAN_DAYS} 天`);
        console.log(`季节性: 冬季(12-2月)×1.3, 夏季(6-8月)×1.2, 春秋×1.0`);
        console.log('========================================\n');

        await pool.end();
    } catch (error) {
        console.error('\n========================================');
        console.error('❌ 数据重置失败');
        console.error('========================================');
        console.error('错误信息:', error.message);
        console.error('========================================\n');
        process.exit(1);
    }
}

reseedData();
