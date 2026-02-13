@echo off
chcp 65001 >nul
echo ========================================
echo 智能记账应用 - 一键部署脚本
echo ========================================
echo.

echo [检查] Node.js...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到Node.js
    echo.
    echo 请先安装Node.js:
    echo 1. 访问 https://nodejs.org/
    echo 2. 下载并安装 LTS 版本
    echo 3. 安装完成后重启命令行
    echo.
    pause
    exit /b 1
)
echo ✅ Node.js 已安装
node --version
echo.

echo [检查] Git...
where git >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到Git
    echo.
    echo 请先安装Git:
    echo 1. 访问 https://git-scm.com/
    echo 2. 下载并安装（全部默认选项）
    echo 3. 安装完成后重启命令行
    echo.
    pause
    exit /b 1
)
echo ✅ Git 已安装
git --version
echo.

echo ========================================
echo 准备部署到GitHub和Vercel
echo ========================================
echo.
echo 请确保你已经：
echo 1. ✅ 注册了GitHub账号
echo 2. ✅ 在GitHub创建了新仓库
echo 3. ✅ 复制了仓库地址
echo.
pause

echo.
echo [步骤1] 初始化Git仓库...
if exist ".git" (
    echo ✅ Git仓库已存在
) else (
    call git init
    echo ✅ Git仓库已初始化
)
echo.

echo [步骤2] 配置Git用户信息...
echo 请输入你的GitHub用户名：
set /p GIT_USERNAME=
echo 请输入你的GitHub邮箱：
set /p GIT_EMAIL=
call git config user.name "%GIT_USERNAME%"
call git config user.email "%GIT_EMAIL%"
echo ✅ Git配置完成
echo.

echo [步骤3] 添加文件到Git...
call git add .
echo ✅ 文件已添加
echo.

echo [步骤4] 提交代码...
call git commit -m "初始提交：智能记账应用"
if %errorlevel% neq 0 (
    echo ⚠️  提交失败，可能没有更改
) else (
    echo ✅ 代码已提交
)
echo.

echo [步骤5] 添加远程仓库...
echo 请输入你的GitHub仓库地址（例如：https://github.com/用户名/仓库名.git）：
set /p REPO_URL=
call git remote remove origin 2>nul
call git remote add origin "%REO_URL%"
echo ✅ 远程仓库已添加
echo.

echo [步骤6] 推送到GitHub...
call git branch -M main
call git push -u origin main
if %errorlevel% neq 0 (
    echo.
    echo ⚠️  推送失败！
    echo.
    echo 可能的原因：
    echo 1. 需要登录GitHub（会弹出浏览器）
    echo 2. 仓库地址不正确
    echo 3. 网络问题
    echo.
    echo 请手动执行：
    echo   git push -u origin main
    echo.
    pause
    exit /b 1
)
echo ✅ 代码已推送到GitHub
echo.

echo ========================================
echo ✅ GitHub部署完成！
echo ========================================
echo.
echo 下一步：部署到Vercel
echo.
echo 1. 访问 https://vercel.com
echo 2. 用GitHub账号登录
echo 3. 点击 "Add New Project"
echo 4. 选择你的仓库
echo 5. Framework选择：Vite
echo 6. 点击 "Deploy"
echo.
echo 详细步骤请查看：完整部署步骤.md
echo.
pause
