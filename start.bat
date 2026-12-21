@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo  EBS 前端启动
echo ============================================
if not exist "node_modules" (
    echo 首次运行：安装前端依赖...
    npm install
)
echo 启动前端 http://localhost:5173
npm run dev
pause
