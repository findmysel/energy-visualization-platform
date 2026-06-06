@echo off
chcp 65001 >nul
echo ========================================
echo 数据库一键初始化脚本
echo ========================================
echo.

cd backend

echo [1/2] 初始化数据库表结构...
node scripts\init-database.js
if %errorlevel% neq 0 (
    echo.
    echo ❌ 数据库初始化失败！
    echo.
    echo 可能的原因：
    echo   1. MySQL服务未启动
    echo   2. 数据库密码错误
    echo   3. Node.js未安装
    echo.
    echo 解决方案：
    echo   1. 启动MySQL服务: net start MySQL80
    echo   2. 检查 backend\.env 文件中的密码配置
    echo   3. 或使用内存模式（无需MySQL）
    echo.
    pause
    exit /b 1
)

echo.
echo [2/2] 生成测试数据...
node scripts\reseed-data.js
if %errorlevel% neq 0 (
    echo.
    echo ❌ 数据生成失败！
    pause
    exit /b 1
)

echo.
echo ========================================
echo ✅ 数据库初始化完成！
echo ========================================
echo.
echo 下一步：
echo   双击运行 start_project.bat 启动项目
echo.
pause
