# API Reference

CardioVision Analytics exposes RESTful APIs across its two core backend services. We utilize Swagger/OpenAPI for interactive, self-documenting API exploration.

## 1. Spring Boot API (Core Backend)

The Spring Boot application handles all client-facing requests and database persistence.

- **Local Swagger UI URL**: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
- **OpenAPI JSON**: [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs)

### Key Endpoint Groups:
- **`/api/ocr/**`**: Endpoints for uploading medical reports. Internally calls the FastAPI service, validates ranges, and stores the results.
- **`/api/predictions/**`**: Endpoints to trigger ML predictions based on OCR data and fetch prediction history.
- **`/api/dashboard/**`**: Endpoints for workspace-wide summary statistics and chart data.
- **`/api/chat/**`**: Endpoints for interacting with the RAG chatbot.

*Note: The platform is authentication-free. All endpoints operate on a shared workspace, so no credentials are required.*

## 2. FastAPI (AI Service)

The FastAPI application is an internal microservice dedicated to running Python-based AI and ML tasks.

- **Local Swagger UI URL**: [http://localhost:8000/ai/docs](http://localhost:8000/ai/docs)
- **OpenAPI JSON**: [http://localhost:8000/ai/openapi.json](http://localhost:8000/ai/openapi.json)

### Key Endpoint Groups:
- **`/ai/ocr/extract`**: Accepts image/PDF uploads and returns structured JSON of extracted clinical features. Uses Groq + EasyOCR.
- **`/ai/predict`**: Accepts structured clinical data and returns XGBoost and Random Forest prediction results (Risk Score, Heart Age).
- **`/ai/rag/chat`**: RAG-powered endpoint using LangChain. Provides both standard and SSE streaming responses.

*Note: The FastAPI service is intended to be called internally by the Spring Boot backend and does not handle user authentication directly.*
