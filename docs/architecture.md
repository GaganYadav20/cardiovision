# System Architecture

CardioVision Analytics uses a robust, microservices-based architecture to separate concerns, ensure security, and provide scalable AI inference.

## High-Level Architecture Diagram

```mermaid
graph TD
    Client[Browser / Next.js Client]
    subgraph Frontend [Next.js App Router]
        Dashboard[Dashboard UI]
        RAG[RAG Chat UI]
        OCR_UI[Upload OCR]
        History[Prediction History]
    end
    Client --> Frontend
    
    subgraph SpringBoot [Spring Boot Backend - Port 8080]
        DashCtrl[DashboardController]
        OcrCtrl[OcrController]
        PredCtrl[PredictionController]
        ChatCtrl[ChatController]
    end
    Frontend -->|REST / JSON| SpringBoot
    
    subgraph FastAPI [FastAPI AI Service - Port 8000]
        AI_OCR[/ai/ocr/extract]
        AI_PRED[/ai/predict]
        AI_CHAT[/ai/rag/chat]
    end
    SpringBoot -->|Internal REST| FastAPI
    
    subgraph Database [PostgreSQL 16]
        DB_OCR[(ocr_data)]
        DB_Pred[(predictions)]
        DB_Chat[(chat_history)]
        DB_Dash[(dashboard)]
    end
    SpringBoot -->|JPA/Hibernate| Database
    FastAPI -->|SQLAlchemy| Database
```

## Logic Flows

### 1. Workspace Model

The platform is **authentication-free**: there are no user accounts, logins, or JWT / OAuth / Firebase components. All OCR data, predictions, chat history, and dashboard statistics belong to a single shared workspace, so the app runs without any identity configuration.

### 2. OCR Pipeline

The OCR pipeline combines multiple engines to handle diverse medical report formats:
1. **Groq Vision**: High-level structural extraction.
2. **EasyOCR (GPU)**: Primary fallback for clear printed text.
3. **Tesseract**: Secondary fallback for complex layouts.
4. **EasyOCR (CPU)**: Ultimate fallback if GPU memory is exhausted.

**Human-in-the-Loop**: The extracted data is returned to the frontend. The user must review, correct, and explicitly submit it. **No data is saved automatically.**

### 3. ML Prediction Pipeline

When validated OCR data is submitted:
1. The backend forwards the data to the FastAPI service (`/ai/predict`).
2. FastAPI processes the data through two pre-trained models:
   - **XGBoost**: Predicts the likelihood of cardiovascular risk (Risk Score, Confidence).
   - **Random Forest**: Predicts the presence of heart disease and estimates "Heart Age".
3. Results are saved in the `predictions` table and aggregated into the `dashboard` table.

### 4. RAG Chatbot (AI Doctor)

The Chatbot is built using LangChain:
1. It retrieves the workspace's `ocr_data` and `predictions` from the PostgreSQL database using SQLAlchemy.
2. This data is injected into the LLM context.
3. The LLM (hosted on Groq or Ollama) provides personalised, contextual responses.
4. Supports SSE (Server-Sent Events) streaming for real-time response rendering.

## Database Schema Highlights

The platform uses four tables in a single shared workspace:
- `ocr_data`: 23 clinical features per uploaded report.
- `predictions`: ML results (risk score, category, confidence, heart age, recommendations).
- `chat_history`: rolling-window chat memory (last 5 messages).
- `dashboard`: single aggregated row with counts, arrays, and `time_series` JSONB.

There is no `users` table.
