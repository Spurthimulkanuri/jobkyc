@echo off
title Flask Backend Server
echo Starting MySQL Database Initialization...
python backend/db_init.py
echo.
echo Starting Flask Backend Server on http://localhost:5000...
echo.
python backend/app.py
pause
