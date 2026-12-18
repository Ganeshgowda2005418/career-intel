# Career Intel | Docker edition

## Quick start for Windows

Extract into a fresh folder. Open Docker Desktop with Linux containers. In PowerShell open the career-intel folder containing compose.yaml and run

```powershell
.\start.cmd
```

This creates a random JWT secret in the root .env once and runs Docker Compose. Keep the secret private. Initial setup downloads Docker images, CPU PyTorch and the MiniLM model, so allow several GB and a working network. Open http://localhost:3000 and register a test account. Check http://localhost:3000/health for the ML status.

Compose creates its own named MongoDB volume. It leaves your existing local accounts and resumes in the original database. Use the manual setup below to access those. The container stack does not need the manual api/.env file, the previous MongoDB container or a local Python installation.

```powershell
docker compose ps
docker compose logs --tail 60
docker compose down
```

The last command stops the stack and keeps its data. Avoid the -v option if you want to keep accounts. Run start.cmd again to restart. For the optional sample comparison, run these once after startup

```powershell
docker compose cp .\eval api:/eval
docker compose exec api node dist/scripts/seed.js
```

## CI and hosting

The workflow at .github/workflows/ci.yml runs on pushes, pull requests and manual dispatches. Copy this source into your existing Git checkout on a new branch, including .github and the .dockerignore files. Review git status for secrets before pushing. A ZIP alone cannot trigger GitHub Actions. The integration test runs against an isolated CI database and creates a synthetic account and PDF. Run it locally from PowerShell with a disposable Compose database using

```powershell
Get-Content -Raw .\scripts\smoke.py | docker compose exec -T ml python -
```

For Linux with Docker Compose, create the root .env once and start

```sh
umask 077
test -e .env || printf 'JWT_SECRET=%s\n' "$(openssl rand -hex 48)" > .env
docker compose up --build -d --wait --wait-timeout 300
```

Only nginx is published, on loopback. For a hosted demo use a TLS reverse proxy to 127.0.0.1:3000 with upload limit 6 MB and a timeout of at least 135 seconds. Restrict demo access and use synthetic resumes. Before accepting real resumes add rate limits, deletion and retention controls, and protected database backups. This workflow checks changes and does not publish them.

## Original manual setup

# Career Intel

Extract to a fresh folder, for example under Downloads. This is the complete updated source from the committed archive. Keep your old project for its .env and any uncommitted edits. No separate add-on is needed.

## Windows setup (Git Bash)

Use Node 24, Python 3.11 or 3.12, and MongoDB. Start your existing MongoDB instance (for an existing container named mongo, run `docker start mongo`). Copy your previous api/.env privately into the new api folder to reuse your database. For a fresh local database, create api/.env with the following settings and replace the JWT_SECRET placeholder with a long random value generated locally using `openssl rand -hex 32`.

```
MONGO_URL=mongodb://127.0.0.1:27017/career-intel
JWT_SECRET=replace-with-your-random-value
ML_URL=http://127.0.0.1:8000
PORT=4000
```

Open three terminals at the extracted career-intel root. Run each block in a different terminal.

### 1. ML service

```bash
cd ml-service
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements.txt
.venv/Scripts/python.exe -m uvicorn main:app --port 8000
```

The first launch downloads all-MiniLM-L6-v2. Wait for startup. You can also reuse your existing Python environment by running its interpreter from the new ml-service directory.

### 2. API

```bash
cd api
npm ci
npm run dev
```

Check http://localhost:4000/health for ML status. The optional sample comparison uses npm run seed in api. Live search does not need sample jobs.

### 3. Web

```bash
cd web
npm ci
npm run dev
```

Open the local URL printed by Vite. Set VITE_API_URL in web/.env only if the API is somewhere other than http://localhost:4000.

## Try it

1. Sign in or register. Open Resume & ATS and upload a selectable-text PDF up to 5 MB.
2. Discover starts with India only. Clear that box for global listings. Search by employer or title, select an experience level and press Search jobs. Early career includes internships, fresher roles and junior roles. Level estimates use title and experience phrases. Always check the actual requirements. Location matching uses city names and country text, so some roles may be missed.
3. Results are ordered by posting date and ranked in groups of 40. Skill lab analyzes only the current group. Coverage is the share of recognized mentions, including optional skills. Matching emphasizes technical lines and discounts sparse evidence. The simulator counts jobs meeting 70% coverage, excluding postings without recognized skills. No predictions of hiring probability are made.
4. Save before following Apply, then update the status manually in Applications. The theme button switches light and dark modes.
5. The server caches public postings for 15 minutes from Ashby (Linear, PostHog, Ramp, Notion), Greenhouse (Rubrik, Okta, Zscaler, Groww) and Lever (FamPay). No provider keys required. Availability changes and some filters may return zero results. Employer favicons from Google’s favicon service are included for identification. Review provider and brand terms before publishing.

## Upgrade from the first version (Windows PowerShell)

Extract into a NEW folder. Stop the old three dev servers with Ctrl+C and leave MongoDB running. From the new career-intel folder copy api/.env from the previous version. With the same MONGO_URL and JWT_SECRET, accounts and saved jobs stay available. If your old folder is still under Downloads, use the commands below in three PowerShell windows, each starting in the new career-intel folder. This reuses the previous Python environment. If your old environment is elsewhere, use its actual python.exe path or follow the fresh setup above.

```powershell
# Terminal 1
$old = "$HOME\Downloads\career-intel-updated\career-intel"
Copy-Item "$old\api\.env" .\api\.env
Set-Location .\ml-service
& "$old\ml-service\.venv\Scripts\python.exe" -m uvicorn main:app --port 8000

# Terminal 2
Set-Location .\api
npm.cmd ci
npm.cmd run dev

# Terminal 3
Set-Location .\web
npm.cmd ci
npm.cmd run dev
```

Re-upload your PDF to refresh the stored resume tags after upgrading. Live matching extracts skills from the saved text on each search. The existing offline evaluation still uses the historical ranking formula. Its numbers do not measure this updated ranker.
