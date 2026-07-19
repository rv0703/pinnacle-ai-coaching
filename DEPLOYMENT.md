# Cloud deployment

The application is packaged as a frontend container, FastAPI backend, and PostgreSQL database. The frontend serves the React app and proxies `/api/*` to the backend, so the public deployment only needs one web port.

## Run locally with the production containers

```bash
cp .env.example .env
# Change POSTGRES_PASSWORD and SECRET_KEY in .env
docker compose up --build -d
docker compose exec backend python init_db.py
```

Open `http://localhost:8000`. The API health endpoint is `http://localhost:8000/api/health`.

The demo accounts created by `init_db.py` are:

- Admin: `admin@coaching.com` / `adminpassword`
- Teacher: `teacher@coaching.com` / `teacher123`
- Student: `student1@test.com` / `student`

Change or remove these credentials before exposing the application publicly.

## Deploy to a cloud VM

1. Provision a small Ubuntu VM with Docker and Docker Compose.
2. Copy the repository to the VM.
3. Create `.env` from `.env.example` and use long random values for both secrets.
4. Run `docker compose up --build -d`.
5. Run `docker compose exec backend python init_db.py` once.
6. Point the DNS record at the VM and put HTTPS in front of port `8000` using Caddy, Nginx, or a cloud load balancer.

For production, use a managed PostgreSQL database instead of the bundled database service by setting `DATABASE_URL` on the backend and removing the `db` service dependency.

## Render/Railway/Fly.io

Use the same container layout: deploy `backend` as a web service, `frontend` as the public web service, and attach managed PostgreSQL. Set these backend variables:

```text
DATABASE_URL=<managed-postgres-url>
SECRET_KEY=<random-secret>
ENVIRONMENT=production
CORS_ORIGINS=<frontend-public-url>
```

For a separately hosted frontend, build it with `VITE_API_URL=<backend-public-url>`; for the included Docker setup leave `VITE_API_URL=/api` so the Nginx proxy handles it.

## Easiest free deployment: Render + Neon

This repository includes `render.yaml` for the two Render services. Render's free web service can sleep after inactivity, so the first request after a quiet period may take longer. Create a free Neon PostgreSQL project, copy its pooled connection string, and then:

1. Push this repository to GitHub.
2. In Render, choose **New > Blueprint** and select the repository.
3. Set `DATABASE_URL` on `pinnacle-ai-coaching-api` to the Neon connection string.
4. Deploy both services and open the generated `pinnacle-ai-coaching` URL.
5. Set the backend `CORS_ORIGINS` to the exact frontend URL, for example `https://pinnacle-ai-coaching.onrender.com`.
6. Run the database initialization once using the backend service shell: `python init_db.py`.

Neon currently offers a free PostgreSQL plan, while Render documents the limitations of its free web services. Check the providers' current limits before launching a public school deployment.

## Backups and operations

- Enable daily PostgreSQL backups and test restoring one before launch.
- Monitor `/health` and container logs.
- Do not commit `.env`, database files, or generated logs.
- Replace the mock payment and mock AI responses with provider integrations before treating payments or AI output as production services.
