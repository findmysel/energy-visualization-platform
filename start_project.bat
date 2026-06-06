@echo off
echo Starting Energy Visualization Platform...

echo Starting Backend Server...
start cmd /k "cd backend && npm start"

echo Starting Frontend Dev Server...
start cmd /k "cd frontend && npm run dev"

echo.
echo Both servers are starting in separate windows.
echo Backend: http://localhost:3000
echo Frontend: http://localhost:5173
echo.
pause
