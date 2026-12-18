# Career Intel

### AI-Powered Resume Analysis & Job Matching Platform

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

Career Intel is a full-stack career intelligence platform that helps job seekers analyze their resumes, discover relevant job opportunities, identify skill gaps, and track applications in one place.

The platform combines natural language processing, semantic similarity, and live job listings to help users understand how their skills align with industry requirements.

## Features

| Feature | Description |
|---------|-------------|
| Resume Analysis | Extract text and identify technical skills from PDF resumes |
| ATS Analysis | Review resume content and skill alignment |
| Intelligent Job Matching | Rank job opportunities using resume information and job requirements |
| Live Job Discovery | Search current openings from multiple job providers |
| Skill Gap Analysis | Identify missing skills across relevant job listings |
| Skill Simulator | Explore how learning additional skills could improve job coverage |
| Application Tracker | Save opportunities and manage application statuses |
| Authentication | Register and sign in using JWT-based authentication |
| Dark Mode | Switch between light and dark themes |
| Docker Support | Run the complete application using Docker Compose |

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- Lucide React

### Backend

- Node.js
- Express.js
- TypeScript
- JWT Authentication
- Mongoose

### Machine Learning & NLP

- Python
- FastAPI
- Sentence Transformers
- PyTorch
- Scikit-learn
- NumPy
- PyMuPDF
- all-MiniLM-L6-v2

### Database & DevOps

- MongoDB
- Docker
- Docker Compose
- Nginx
- GitHub Actions

## System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[Nginx]
    C --> D[Node.js Express API]

    D --> E[(MongoDB)]
    D --> F[FastAPI ML Service]
    D --> G[Job Providers]

    F --> H[Resume Parsing]
    F --> I[Sentence Transformers]
    F --> J[Skill Extraction]

    G --> K[Ashby]
    G --> L[Greenhouse]
    G --> M[Lever]
```

The application runs as four Docker services.

| Service | Responsibility |
|---------|----------------|
| Web | React frontend and Nginx reverse proxy |
| API | Authentication, job discovery and application management |
| ML | Resume processing and machine learning operations |
| MongoDB | Persistent application data storage |

## How It Works

1. **Create an account** and sign in.
2. **Upload your resume** as a selectable-text PDF up to 5 MB.
3. **Discover jobs** using company, job title, location and experience filters.
4. **Review job matches** based on your resume and recognized skills.
5. **Analyze skill gaps** using the Skill Lab.
6. **Save opportunities** and track your application progress.

## Live Job Integrations

Career Intel retrieves public job postings from multiple recruitment platforms.

| Provider | Companies |
|----------|-----------|
| Ashby | Linear, PostHog, Ramp, Notion |
| Greenhouse | Rubrik, Okta, Zscaler, Groww |
| Lever | FamPay |

- No job provider API keys required.
- Public job listings are cached for 15 minutes.
- Supports India-specific and global job searches.
- Includes experience-level filtering for early-career opportunities.

Job availability depends on the listings published by each employer.

## Getting Started

### Prerequisites

- Git
- Docker Desktop or Docker Engine
- Docker Compose
- Internet connection for the initial build

### 1. Clone the repository

```bash
git clone https://github.com/Ganeshgowda2005418/career-intel.git
cd career-intel
```

### 2. Start the application

#### Windows — PowerShell

Start Docker Desktop with Linux containers enabled.

```powershell
.\start.cmd
```

#### Windows — Git Bash

```bash
./start.cmd
```

The startup script automatically generates a random JWT secret on the first run, builds the Docker images and starts all services.

#### Linux

```bash
umask 077
test -e .env || printf 'JWT_SECRET=%s\n' "$(openssl rand -hex 48)" > .env

docker compose up --build -d --wait --wait-timeout 300
```

The initial build downloads Docker images, PyTorch dependencies and the MiniLM model. Allow several gigabytes of free disk space.

### 3. Access the application

| Endpoint | URL |
|----------|-----|
| Application | http://localhost:3000 |
| Health Check | http://localhost:3000/health |

### 4. Verify running containers

```bash
docker compose ps
```

All four services should report a healthy status.

## Docker Commands

| Command | Purpose |
|---------|---------|
| `docker compose up -d` | Start services |
| `docker compose up --build -d` | Rebuild and start services |
| `docker compose ps` | Check container status |
| `docker compose logs -f` | Stream container logs |
| `docker compose restart` | Restart services |
| `docker compose down` | Stop and remove containers while preserving named volumes |

MongoDB uses a persistent Docker volume. Avoid running `docker compose down -v` unless you intend to delete the stored data.

## Project Structure

```text
career-intel/
├── .github/
│   └── workflows/
│       └── ci.yml         # GitHub Actions workflow
├── api/                   # Node.js and Express backend
├── ml-service/            # Python ML and NLP service
├── web/                   # React frontend
├── eval/                  # Evaluation resources
├── scripts/               # Utility and testing scripts
├── compose.yaml           # Docker Compose configuration
├── start.cmd              # Windows startup script
├── .gitignore
└── README.md
```

## Machine Learning & Matching

Career Intel uses NLP techniques to compare resume content with job descriptions.

### Resume Processing

- PDF text extraction using PyMuPDF
- Technical skill identification
- Resume text processing
- Semantic embeddings using all-MiniLM-L6-v2

### Job Matching

- Semantic similarity analysis
- Technical skill coverage
- Experience-level filtering
- Job relevance ranking
- Missing skill identification

### Skill Lab

The Skill Lab helps users explore which skills appear frequently across job opportunities and how additional skills could affect their coverage.

The simulator measures how many jobs meet a 70% recognized-skill coverage threshold. Jobs without recognized skills are excluded.

Matching scores are informational estimates and do not predict hiring probability.

## Local Development Without Docker

For developers who prefer to run each service independently.

### Requirements

- Node.js 24
- Python 3.11 or 3.12
- MongoDB

### Environment Configuration

Create an `api/.env` file.

```env
MONGO_URL=mongodb://127.0.0.1:27017/career-intel
JWT_SECRET=replace_with_a_secure_random_secret
ML_URL=http://127.0.0.1:8000
PORT=4000
```

Generate a secure secret using:

```bash
openssl rand -hex 32
```

Never commit `.env` files or authentication secrets.

Run the following commands in three separate Git Bash terminals from the project root.

### Terminal 1 — ML Service

```bash
cd ml-service

python -m venv .venv

.venv/Scripts/python.exe -m pip install -r requirements.txt

.venv/Scripts/python.exe -m uvicorn main:app --port 8000
```

### Terminal 2 — Backend

```bash
cd api

npm ci

npm run dev
```

### Terminal 3 — Frontend

```bash
cd web

npm ci

npm run dev
```

Open the local URL displayed by Vite.

## Testing & Continuous Integration

The project includes a GitHub Actions workflow located at:

```text
.github/workflows/ci.yml
```

The workflow runs on:

- Push events
- Pull requests
- Manual workflow dispatches

Integration testing uses an isolated database, a synthetic account and a generated PDF.

### Run the integration test locally

Use a disposable Docker Compose database and run the following in PowerShell.

```powershell
Get-Content -Raw .\scripts\smoke.py | docker compose exec -T ml python -
```

## Security & Privacy

- JWT-based authentication
- Environment-based secret management
- Persistent MongoDB storage
- Internal Docker service networking
- Localhost-only web exposure by default

For public deployment, configure HTTPS, rate limiting, protected database backups and appropriate resume retention and deletion policies.

Use synthetic resumes for public demonstrations.

## Limitations

- Resume parsing requires selectable PDF text.
- Job availability depends on external providers.
- Experience and location filters use text-based estimates.
- Skill analysis operates on the current group of job results.
- Historical offline evaluation results use an earlier ranking formula.

## Future Enhancements

- [ ] AI-powered resume improvement suggestions
- [ ] Personalized career recommendations
- [ ] Resume keyword optimization
- [ ] Email notifications for matching jobs
- [ ] Interview preparation assistant
- [ ] Application analytics dashboard
- [ ] Cloud deployment

## Author

**Ganesh Gowda**

[![GitHub](https://img.shields.io/badge/GitHub-Ganeshgowda2005418-181717?style=for-the-badge&logo=github)](https://github.com/Ganeshgowda2005418)

---

If you find this project useful, consider giving it a star.
