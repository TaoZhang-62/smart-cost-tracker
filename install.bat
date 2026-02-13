@echo off
chcp 65001 >nul
echo ========================================
echo 智能记账应用 - 自动安装脚本
echo ========================================
echo.

echo [1/3] 检查Node.js安装...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到Node.js
    echo.
    echo 请先安装Node.js:
    echo 1. 访问 https://nodejs.org/
    echo 2. 下载并安装 LTS 版本
    echo 3. 安装完成后重启命令行，再次运行此脚本
    echo.
    pause
    exit /b 1
)

echo ✅ Node.js 已安装
node --version
echo.

echo [2/3] 安装项目依赖...
call npm install
if %errorlevel% neq 0 (
    echo ❌ 依赖安装失败
    pause
    exit /b 1
)

echo.
echo [3/3] ✅ 安装完成！
echo.
echo 现在可以运行以下命令启动应用:
echo   npm run dev
echo.
pause
