@echo off
echo ===================================================
echo   DANG KHOI DONG HE THONG LOCAL RAG ENTERPRISE...
echo ===================================================

:: 1. Chay Ollama Service o cửa sổ ẩn/ngầm
echo [1/3] Dang khoi dong Ollama Service...
start /b ollama serve

:: Chờ 3 giây để Ollama sẵn sàng
timeout /t 3 /nobreak >nul

:: 2. Khởi chạy FastAPI Backend
echo [2/3] Dang khoi dong FastAPI Backend...
start "FastAPI Backend" cmd /k "cd backend && python main.py"

:: 3. Khởi chạy React Frontend
echo [3/3] Dang khoi dong React Frontend...
start "React Frontend" cmd /k "cd frontend && npm run dev"

echo ===================================================
echo HE THONG DA KHOI DONG HOAN TAT!
echo Web App: http://localhost:5173
echo API Docs: http://localhost:8000/docs
echo ===================================================