@echo off
setlocal
cd /d "%~dp0"
if not exist .env (
  powershell.exe -NoProfile -Command "$b=New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [IO.File]::WriteAllText('.env','JWT_SECRET='+[Convert]::ToBase64String($b))"
  if errorlevel 1 exit /b 1
)
docker compose up --build -d --wait --wait-timeout 300
if errorlevel 1 (
  docker compose ps
  echo Check docker compose logs and confirm Docker Desktop is running.
  exit /b 1
)
echo Open http://localhost:3000
