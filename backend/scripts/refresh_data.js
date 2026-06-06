const mysql = require('mysql2/promise');
require('dotenv').config();

async function refreshData() {
    const dbConfig = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '123456',
        database: process.env.DB_NAME || 'energy_data',
        port: parseInt(process.env.DB_PORT) || 3306
    };

    console.log('正在连接数据库以刷新时间戳...');

    try {
        const connection = await mysql.createConnection(dbConfig);
        console.log('✅ 数据库连接成功');

        // 将所有记录的时间戳更新为最近 30 天内的随机时间
        // 我们简单地将所有数据的时间平移到当前时间附近
        const [result] = await connection.execute(`
      UPDATE energy_data 
      SET timestamp = DATE_SUB(NOW(), INTERVAL FLOOR(RAND() * 25) DAY)
    `);

        console.log(`🚀 成功更新 ${result.affectedRows} 条记录的时间戳！`);

        await connection.end();
        console.log('✨ 数据刷新完成。');
    } catch (err) {
        console.error('❌ 刷新失败:', err.message);
    }
}

refreshData();
