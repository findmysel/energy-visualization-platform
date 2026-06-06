/**
 * 数据库初始化脚本
 * 
 * 功能: 创建数据库表结构和初始数据
 * 
 * 使用方法:
 *   node backend/scripts/init-database.js
 * 
 * 说明:
 *   - 自动创建所需的数据库表
 *   - 创建默认管理员账号
 *   - 创建数据源记录
 *   - 在运行 reseed-data.js 之前必须先运行此脚本
 */

const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456',
    database: process.env.DB_NAME || 'energy_data',
    port: parseInt(process.env.DB_PORT) || 3306
};

async function initDatabase() {
    console.log('========================================');
    console.log('数据库初始化脚本');
    console.log('========================================');
    console.log(`数据库: ${dbConfig.database}`);
    console.log(`主机: ${dbConfig.host}:${dbConfig.port}`);
    console.log(`用户: ${dbConfig.user}`);
    console.log('========================================\n');

    let connection;

    try {
        // 1. 连接到MySQL服务器（不指定数据库）
        console.log('步骤 1/5: 连接到MySQL服务器...');
        connection = await mysql.createConnection({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password,
            port: dbConfig.port
        });
        console.log('✅ MySQL连接成功\n');

        // 2. 创建数据库（如果不存在）
        console.log('步骤 2/5: 创建数据库...');
        await connection.query(
            `CREATE DATABASE IF NOT EXISTS ${dbConfig.database} DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );
        console.log(`✅ 数据库 "${dbConfig.database}" 已就绪\n`);

        // 3. 切换到目标数据库
        await connection.query(`USE ${dbConfig.database}`);

        // 4. 创建表结构
        console.log('步骤 3/5: 创建数据表...');

        // 用户表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role VARCHAR(20) DEFAULT 'user',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_username (username)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表'
        `);
        console.log('  ✓ 用户表 (users)');

        // 数据源表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS data_sources (
                id INT AUTO_INCREMENT PRIMARY KEY,
                source_name VARCHAR(100) NOT NULL,
                source_type VARCHAR(50),
                credibility INTEGER DEFAULT 80,
                data_format VARCHAR(20) DEFAULT 'JSON',
                update_frequency VARCHAR(20) DEFAULT 'daily',
                last_update DATETIME DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_source_name (source_name)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='数据源信息表'
        `);
        console.log('  ✓ 数据源表 (data_sources)');

        // 能源数据表
        await connection.query(`
            CREATE TABLE IF NOT EXISTS energy_data (
                id INT AUTO_INCREMENT PRIMARY KEY,
                region VARCHAR(100) NOT NULL,
                timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                energy_type VARCHAR(50) NOT NULL DEFAULT '电力',
                consumption_value DECIMAL(10,2) NOT NULL DEFAULT 0,
                unit VARCHAR(20) DEFAULT 'kWh',
                source_id INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_region (region),
                INDEX idx_timestamp (timestamp),
                INDEX idx_energy_type (energy_type),
                INDEX idx_source_id (source_id),
                FOREIGN KEY (source_id) REFERENCES data_sources(id) ON DELETE SET NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='能源数据表'
        `);
        console.log('  ✓ 能源数据表 (energy_data)');

        console.log('✅ 数据表创建完成\n');

        // 5. 插入初始数据
        console.log('步骤 4/5: 插入初始数据...');

        // 检查并创建管理员账号
        const [users] = await connection.query('SELECT id FROM users WHERE username = ?', ['admin']);
        if (users.length === 0) {
            const hashedPassword = bcrypt.hashSync('123456', 10);
            await connection.query(
                'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
                ['admin', hashedPassword, 'admin']
            );
            console.log('  ✓ 管理员账号已创建');
            console.log('    用户名: admin');
            console.log('    密码: 123456');
        } else {
            console.log('  ✓ 管理员账号已存在');
        }

        // 检查并创建数据源
        const sources = [
            { name: '国家电网', type: 'grid', cred: 98, fmt: 'API' },
            { name: '城市燃气集团', type: 'gas', cred: 95, fmt: 'CSV' },
            { name: '环境监测中心', type: 'sensor', cred: 90, fmt: 'JSON' }
        ];

        for (const src of sources) {
            const [existing] = await connection.query(
                'SELECT id FROM data_sources WHERE source_name = ?',
                [src.name]
            );
            if (existing.length === 0) {
                await connection.query(
                    'INSERT INTO data_sources (source_name, source_type, credibility, data_format) VALUES (?, ?, ?, ?)',
                    [src.name, src.type, src.cred, src.fmt]
                );
                console.log(`  ✓ 数据源已创建: ${src.name}`);
            } else {
                console.log(`  ✓ 数据源已存在: ${src.name}`);
            }
        }

        console.log('✅ 初始数据插入完成\n');

        // 6. 验证表结构
        console.log('步骤 5/5: 验证数据库结构...');
        const [tables] = await connection.query('SHOW TABLES');
        console.log(`  ✓ 共有 ${tables.length} 个数据表`);

        const [userCount] = await connection.query('SELECT COUNT(*) as count FROM users');
        console.log(`  ✓ 用户数: ${userCount[0].count}`);

        const [sourceCount] = await connection.query('SELECT COUNT(*) as count FROM data_sources');
        console.log(`  ✓ 数据源数: ${sourceCount[0].count}`);

        const [dataCount] = await connection.query('SELECT COUNT(*) as count FROM energy_data');
        console.log(`  ✓ 能源数据记录数: ${dataCount[0].count}`);

        console.log('\n========================================');
        console.log('✅ 数据库初始化成功！');
        console.log('========================================');
        console.log('下一步操作:');
        console.log('  1. 运行 node scripts/reseed-data.js 生成测试数据');
        console.log('  2. 运行 npm start 启动服务器');
        console.log('========================================\n');

    } catch (error) {
        console.error('\n========================================');
        console.error('❌ 数据库初始化失败');
        console.error('========================================');
        console.error('错误信息:', error.message);
        console.error('\n可能的原因:');
        console.error('  1. MySQL服务未启动');
        console.error('  2. 数据库密码错误（当前配置: ' + dbConfig.password + '）');
        console.error('  3. 数据库用户权限不足');
        console.error('  4. 端口被占用或防火墙阻止');
        console.error('\n解决方案:');
        console.error('  1. 检查MySQL服务: net start | findstr MySQL');
        console.error('  2. 启动MySQL服务: net start MySQL80');
        console.error('  3. 检查 backend/.env 文件中的数据库配置');
        console.error('========================================\n');
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

initDatabase();
