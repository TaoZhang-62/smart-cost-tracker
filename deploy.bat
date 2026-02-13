@echo off
chcp 65001 >nul
echo ========================================
echo 一键部署到Vercel
echo ========================================
echo.

echo [检查] Node.js...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到Node.js
    echo 请先安装Node.js: https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js 已安装
echo.

echo [检查] Git...
where git >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到Git
    echo 请先安装Git: https://git-scm.com/
    pause
    exit /b 1
)

echo ✅ Git 已安装
echo.

echo [步骤1] 检查Git仓库...
if not exist ".git" (
    echo 初始化Git仓库...
    call git init
    call git add .
    call git commit -m "初始提交"
    echo.
    echo ⚠️  请先在GitHub创建仓库，然后执行：
    echo    git remote add origin https://github.com/你的用户名/仓库名.git
    echo    git push -u origin main
    echo.
    pause
    exit /b 1
)

echo ✅ Git仓库已存在
echo.

echo [步骤2] 安装Vercel CLI...
call npm install -g vercel
if %errorlevel% neq 0 (
    echo ❌ 安装失败
    pause
    exit /b 1
)

echo ✅ Vercel CLI 已安装
echo.

echo [步骤3] 开始部署...
echo.
echo 请按提示操作：
echo 1. 如果首次使用，会要求登录（用浏览器登录）
echo 2. 选择创建新项目
echo 3. 等待部署完成
echo.
pause

call vercel --prod

echo.
echo ========================================
echo 部署完成！
echo ========================================
echo.
echo 你的应用地址已显示在上方
echo 用手机浏览器打开该地址即可使用
echo.
pause
