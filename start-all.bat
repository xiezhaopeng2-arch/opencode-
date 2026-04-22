@echo off
chcp 65001 >nul
echo ========================================
echo 广西规划馆文创商城 - 一键启动
echo ========================================
echo.

echo [1/3] 启动后端服务 (localhost:3000)...
start /d "D:\规划馆实习\文创商城开发\opencode开发6\creative-mall-server" "cmd.exe" /k "npm run dev"

timeout /t 8 /nobreak >nul

echo [2/3] 启动前端H5 (localhost:8080)...
start /d "D:\规划馆实习\文创商城开发\opencode开发6\creative-mall" "cmd.exe" /k "npm run dev:h5"

timeout /t 2 /nobreak >nul

echo [3/3] 启动CMS后台 (localhost:5173)...
start /d "D:\规划馆实习\文创商城开发\opencode开发6\creative-mall-cms" "cmd.exe" /k "npm run dev"

echo.
echo ========================================
echo 启动完成！
echo - 后端: http://localhost:3000
echo - 前端: http://localhost:8080
echo - CMS:  http://localhost:5173
echo ========================================
echo.
pause