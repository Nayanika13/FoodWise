@echo off
cd /d "%~dp0"

echo Starting FoodWise AI Service...
echo Using Windows Selector Event Loop...

.venv\Scripts\python.exe -c "import asyncio; asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy()); from hypercorn.asyncio import serve; from hypercorn.config import Config; from main import app; config=Config(); config.bind=['127.0.0.1:8000']; asyncio.run(serve(app, config))"

pause
