@echo off
chcp 65001 >nul
echo ========================================
echo 启动智能记账应用
echo ========================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到Node.js，请先安装Node.js
    echo 访问 https://nodejs.org/ 下载安装
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo ⚠️  依赖未安装，正在自动安装...
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ 依赖安装失败
        pause
        exit /b 1
    )
)

echo ✅ 启动开发服务器...
echo 浏览器将自动打开，或手动访问显示的地址
echo.
call npm run dev
