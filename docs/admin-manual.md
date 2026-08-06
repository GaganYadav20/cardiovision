# Administrator Manual

This guide covers the deployment, configuration, and maintenance of the CardioVision Analytics platform.

## 1. Environment Requirements

Ensure you have the following installed on your host machine:
- **Java 21+** (for Spring Boot)
- **Node.js 20+** (for Next.js)
- **Python 3.12+** (for FastAPI)
- **PostgreSQL 16**

## 2. Environment Variables

The project uses `.env` files across its services. Below are the key variables you need to configure:

### Backend (Spring Boot)
- `SPRING_DATASOURCE_URL`: PostgreSQL connection string.
- `ENCRYPTION_KEY`: Secret used to encrypt sensitive data at rest.
- `UPLOAD_DIR`: Directory where uploaded medical reports are stored.

### AI Service (FastAPI)
- `DATABASE_URL`: PostgreSQL connection string (SQLAlchemy format).
- `GROQ_API_KEY`: API key for Groq LLM inference.

### Frontend (Next.js)
- `NEXT_PUBLIC_API_URL`: URL pointing to the Spring Boot backend (e.g., `http://localhost:8080`).

## 3. Running the Application (Manual Setup)

### Database Setup
Ensure PostgreSQL is running and create a database (e.g., `cardiovision`). Spring Boot will automatically manage the schema via Flyway on startup.

### AI Service
```bash
cd AI-Service
uv venv
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
uv pip sync requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Backend Service
```bash
cd Backend
./mvnw spring-boot:run
```

### Frontend Client
```bash
cd Frontend
pnpm install
pnpm dev
```

## 4. Running via Docker Compose

A `docker-compose.yml` is provided at the root of the project. This sets up all services (Frontend, Backend, AI-Service, and Postgres).

```bash
docker-compose up --build
```
*Note: Ensure all `.env` files are correctly configured before running docker-compose.*

## 5. Maintenance and Logging

- **Spring Boot Logs**: Accessible via the terminal or log files if configured in `logback-spring.xml`.
- **FastAPI Logs**: Accessible in the terminal. The service loads ML models into memory on startup; watch the logs to ensure models load successfully within the timeout window.
- **Database Migrations**: Flyway handles migrations automatically. Migration scripts are located in `Backend/src/main/resources/db/migration`.
