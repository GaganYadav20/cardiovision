<div align="center">

<img src="Frontend/public/Logo.jpeg" alt="CardioVision Analytics Logo" width="96" height="96" style="border-radius:20px;" />

# **CardioVision Analytics**
**Advanced Cardiac Risk Prediction Platform — built with Next.js, Spring Boot, FastAPI, and Groq.**

---

Four specialized layers. One unified platform. From smart OCR extraction to interactive RAG-powered insights.

[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3-6db33f?style=flat-square&logo=spring-boot)](https://spring.io/projects/spring-boot)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=flat-square&logo=postgresql)](https://www.postgresql.org)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python)](https://www.python.org)
[![Groq](https://img.shields.io/badge/Groq-Vision%20%2B%20Llama--3.3--70b-orange?style=flat-square)](https://console.groq.com)
[![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)](https://choosealicense.com/licenses/mit/)

</div>

---

## Table of Contents

- [What is CardioVision Analytics?](#what-is-cardiovision-analytics)
- [System Architecture](#system-architecture)
- [Logic Flows — In Depth](#logic-flows--in-depth)
  - [1. Authentication](#1-authentication)
  - [2. OCR Pipeline](#2-ocr-pipeline)
  - [3. ML Prediction Pipeline](#3-ml-prediction-pipeline)
  - [4. RAG Chatbot & Memory](#4-rag-chatbot--memory)
  - [5. Dashboard & Time-Series Aggregation](#5-dashboard--time-series-aggregation)
  - [6. Profile Management](#6-profile-management)
- [Security Architecture](#security-architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Getting Started](#getting-started)
  - [Option A — Manual (Recommended)](#option-a--manual-recommended)
  - [Option B — Docker Compose (Under Optimization)](#option-b--docker-compose)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [License](#license)

---

## What is CardioVision Analytics?

CardioVision Analytics is a full-stack, enterprise-grade AI platform designed to predict and monitor cardiac health risks. It bridges the gap between raw medical reports and actionable, patient-friendly insights by combining three specialised microservices with cutting-edge LLM pipelines.

**Key Features:**

| Feature | Description |
|---|---|
| **Smart OCR Extraction** | Upload PDF or image-based medical reports. An adaptive OCR pipeline (Groq Vision → EasyOCR GPU → Tesseract → EasyOCR CPU) extracts clinical features automatically. |
| **Human-in-the-Loop Validation** | Extracted OCR data is **never saved automatically**. It is presented to the user in an editable form; the user reviews, corrects, and explicitly saves it. |
| **Dual-Model ML Prediction** | Feeds validated clinical data through XGBoost (cardiovascular risk) and Random Forest (heart disease) models for a risk score, confidence score, and estimated heart age. |
| **RAG-Powered AI Doctor** | A LangChain agent that privately queries the `ocr_data` and `predictions` records to give personalised, contextual cardiac health insights. |
| **Shared Workspace Data** | No accounts or logins. All reports, predictions, and chat history live in a single shared workspace, so the platform runs out-of-the-box without any identity configuration. |

---

## System Architecture

```text
┌──────────────────────────────────────────────────────────────────┐
│                       Browser / Client                           │
│                                                                  │
│   Next.js 15 (App Router) · TypeScript · Framer Motion           │
│   React Query (server state)                                    │
│                                                                  │
│  ┌───────────┐ ┌──────────────┐ ┌────────────┐ ┌────────────┐    │
│  │ Dashboard │ │  RAG Chat UI │ │ Upload OCR │ │  History   │    │
│  └─────┬─────┘ └──────┬───────┘ └─────┬──────┘ └─────┬──────┘    │
└────────┼──────────────┼───────────────┼──────────────┼───────────┘
         │              │               │              │
         ▼              ▼               ▼              ▼
┌──────────────────────────────────────────────────────────────────┐
│             Spring Boot Backend  (port 8080)                     │
│                                                                  │
│  Controllers:                                                    │
│    DashboardController · OcrController                          │
│    PredictionController · ChatController                        │
│                                                                  │
│  Services:                                                       │
│    OcrService  (forwards to AI-Service, validates ranges, saves) │
│    PredictionService (calls AI-Service, updates dashboard JSONB) │
└─────────────────────────────────┬────────────────────────────────┘
                                  │  Internal REST calls
                                  │  (http://localhost:8000)
┌─────────────────────────────────▼────────────────────────────────┐
│             FastAPI AI Service  (port 8000)                      │
│                                                                  │
│  /ai/ocr/extract   → Adaptive OCR → LLM feature extraction       │
│  /ai/predict       → XGBoost / Random Forest inference           │
│  /ai/rag/chat      → LangChain ReAct agent (non-streaming)       │
│  /ai/rag/chat/stream → LangChain astream_events (SSE streaming)  │
│  /ai/rag/chat/clear  → DELETE chat_history (global workspace)    │
└─────────────────────────────────┬────────────────────────────────┘
                                  │  SQLAlchemy ORM / JPA Hibernate
┌─────────────────────────────────▼────────────────────────────────┐
│                     PostgreSQL 16                                │
│                                                                  │
│   ocr_data      (23 clinical features per upload)                │
│   predictions   (ML results + recommendations JSON)              │
│   chat_history  (role/message pairs, capped at last 5)           │
│   dashboard     (workspace stats + time_series JSONB)            │
└──────────────────────────────────────────────────────────────────┘
```

---

## Logic Flows — In Depth

### 1. Authentication

Authentication was removed from CardioVision. The platform now runs as a single shared workspace with no accounts, logins, or JWT / Firebase / OAuth components. All OCR data, predictions, chat history, and dashboard statistics are global.

---

### 2. OCR Pipeline

The OCR pipeline is a multi-stage process with a smart adaptive extraction engine.

#### Stage 1 — File Upload & Forwarding

```
[Frontend] User uploads PDF / PNG / JPEG / TIFF
        │
        ▼
[Spring Boot] OcrController → OcrService.extractData(file)
  → Builds multipart/form-data request body
  → POST http://localhost:8000/ai/ocr/extract (multipart)
        │
        ▼
[FastAPI] /ocr/extract
  → Validates MIME type (PDF, PNG, JPEG, TIFF)
  → Reads file bytes
```

#### Stage 2 — Adaptive Text Extraction

The text extraction engine tries four methods in priority order:

```
Image/PDF bytes
      │
      ├─ PDF? → PyMuPDF (fitz): renders each page (up to 5) at 2× scale
      │          → feeds each page's PNG bytes back into the image pipeline
      │
      └─ Image?
           │
           ├─ 1. GROQ_API_KEY set?
           │      → ChatGroq("llama-3.2-11b-vision-preview")
           │      → base64 encodes image, sends as image_url message
           │      → returns verbatim transcribed clinical text
           │      → Best quality, cloud-based
           │
           ├─ 2. GPU available? (torch.cuda.is_available())
           │      → EasyOCR(['en'], gpu=True)
           │      → PIL Image → NumPy array → reader.readtext(detail=0)
           │      → Best local quality
           │
           ├─ 3. Tesseract in PATH or C:\Program Files\Tesseract-OCR\?
           │      → pytesseract.image_to_string(PIL Image)
           │      → Lightweight, CPU-based
           │
           └─ 4. Fallback
                  → EasyOCR(['en'], gpu=False)
                  → CPU-only, slowest but always available
```

#### Stage 3 — Anonymisation

Before any text reaches an LLM, a regex scrubs patient names:
```python
re.sub(r'(?i)(name|patient)\s*[:\-]?\s*[A-Za-z\s]+(?:\n|$)', r'\1: [ANONYMIZED]\n', raw_text)
```

#### Stage 4 — LLM Feature Extraction

The anonymised text is sent to a local Ollama `llama3.2` model with a structured system prompt requesting exactly 16 clinical features as a JSON object. The LLM handles messy, unstructured medical report text far better than regex alone.

```
LLM outputs JSON →
  parsed → null fields removed → numeric casting
  → if height + weight present but BMI absent: auto-calculates BMI = weight / (height/100)²
  → height and weight stripped (not needed as separate ML features)
  → confidence set to 0.95 if LLM extraction succeeded

Fallback to regex (PATTERNS dict) if LLM fails or text < 10 chars
  → confidence = found_count / total_patterns
```

#### Stage 5 — Human Review & Commit

> **Critical Design Decision:** The OCR endpoint **does not save to the database**. It returns the extracted features to the frontend for the user to review and edit. Only when the user explicitly clicks "Save" does a second request commit the validated data via `OcrService.saveOcrData()`.

```
[Spring Boot] OcrService.saveOcrData(user, data)
  → Backend range validation for every field:
      age: 18–120, cholesterol: 50–600, resting_bp: 60–250, bmi: 10–60, etc.
  → Sex normalisation: "0"/"f"/"female" → "F"; "1"/"m"/"male" → "M"
  → Saves OcrData entity via JPA
  → Upserts Dashboard record: increments report_count
```

---

### 3. ML Prediction Pipeline

Once OCR data is saved and validated, the user can run an ML prediction.

```
[Frontend] POST /api/predictions/predict
  Body: { features: {...}, model_name: "random_forest" | "xgboost" }
        │
        ▼
[PredictionController] → PredictionService.runAndSavePrediction(user, features, modelName)
        │
        ▼
[FastAPI] POST /ai/predict
  → model_manager.get_model(model_name)  ← pre-loaded PKL files on startup
  → predict(model, features, model_name)
  → predict_heart_age(heart_age_model, features) ← dedicated heart_age model
      fallback: age + 5 if model unavailable
  → if explain=true:
      generate_shap_values()  ← SHAP TreeExplainer
      generate_lime_values()  ← LIME tabular explainer
      generate_feature_importance() ← model.feature_importances_
  → generate_recommendations(risk_category, features)
        │
        ▼
PredictionOutput: { risk_score, risk_category, confidence_score, heart_age,
                    shap_values, lime_values, feature_importance, recommendations }
        │
        ▼
[PredictionService] saves Prediction entity:
  → risk_score, risk_category, confidence_score, heart_age
  → actions = JSON.stringify(recommendations)

[PredictionService] upserts Dashboard:
  → prediction_count + 1
  → severity[] array.append(risk_category)
  → heart_age[] array.append(heart_age)
  → time_series JSONB array.append({ date, risk, heart_age, severity })
```

**Model Feature Split:**

| Model | Features Used |
|---|---|
| **Random Forest (13 features)** | `age`, `sex`, `chest_pain_type`, `resting_bp`, `cholesterol`, `fasting_bs`, `resting_ecg`, `max_hr`, `exercise_angina`, `oldpeak`, `st_slope`, `num_major_vessels`, `thal` |
| **XGBoost (12 features)** | `age`, `height`, `weight`, `systolic_bp`, `diastolic_bp`, `cholesterol`, `glucose`, `physical_activity`, `bmi`, `pulse_pressure`, `map`, `risk_factor_count` |

---

### 4. RAG Chatbot & Memory

The chatbot uses a **LangGraph ReAct agent** with two parameterless tools that query the shared workspace's clinical data.

#### Data Retrieval Tools

```
[Spring Boot] ChatController.chat()
  → POST http://localhost:8000/ai/rag/chat { message }
        │
        ▼
[FastAPI] chat_with_agent(request)
  → create_agent_tools()
      → tools are parameterless from the LLM's perspective

  Tool: get_ocr_data()
    → SELECT * FROM ocr_data ORDER BY created_at DESC
    → returns all clinical records as JSON

  Tool: get_predictions()
    → SELECT * FROM predictions ORDER BY created_at DESC
    → returns model_used, risk_score, risk_category, confidence_score,
               heart_age, actions, created_at

  SystemMessage: "You are an AI cardiologist assistant. Use get_ocr_data and
    get_predictions tools to answer the user's questions."
```

#### Chat Memory Management

```
On every chat request:
  1. Query last N chat_history rows ordered ASC (conversation order)
  2. If > 5 rows, keep only the last 5 (context window management)
  3. Build LangChain message list: [HumanMessage | AIMessage, ...]
  4. Append current HumanMessage
  5. Save current HumanMessage to DB immediately (before agent runs)
  6. Agent runs → extracts final AIMessage reply
  7. Save AIMessage reply to DB
  8. Enforce 10-row limit (5 Q&A pairs):
     → count all rows → delete oldest if > 10
```

#### Streaming Chat (SSE)

```
[Frontend] fetch → POST /api/chat/stream
  → Spring Boot proxies as Flux<String> (WebFlux SSE)
        │
        ▼
[FastAPI] /ai/rag/chat/stream
  → agent.astream_events({ messages }, version="v2")
  → filters for event kind == "on_chat_model_stream"
  → yields: data: {"content": "<chunk>"}\n\n
  → on completion: saves full reply to DB via a fresh SQLAlchemy session
  → yields: data: [DONE]\n\n
```

#### Clearing Chat History

When the dustbin button is pressed:

```
[Frontend] DELETE /api/chat/clear
        │
        ▼
[Spring Boot] ChatController.clearChat()
  → DELETE http://localhost:8000/ai/rag/chat/clear
        │
        ▼
[FastAPI] DELETE /ai/rag/chat/clear
  → db.query(ChatHistory).delete()
  → db.commit()
  ← Deletes the entire shared chat history
```

---

### 5. Dashboard & Time-Series Aggregation

The dashboard provides **workspace-wide statistics** aggregated across the entire shared workspace.

#### Global Summary (`GET /api/dashboard/global-summary`)
- `total_reports` — `ocrDataRepository.count()`
- `total_predictions` — `predictionRepository.count()`
- `high_risk_patients` — custom JPQL: counts predictions with `risk_category IN ('HIGH', 'CRITICAL')`
- `avg_heart_age` — AVG aggregation over `heart_age` column

#### Dashboard Summary (`GET /api/dashboard/summary`)
- Reads the single `dashboard` table row (`findFirstByOrderByIdAsc`)
- Returns `report_count`, `prediction_count`, latest `severity` (last element of the ARRAY), latest `heart_age` (last element of the ARRAY), and `plan`

#### Heart Age Time-Series Chart (`GET /api/dashboard/heart-age-history`)
- Reads `dashboard.time_series` (JSONB array)
- Each entry: `{ "date": "2026-01-01 12:00:00", "risk": 0.72, "heart_age": 58, "severity": "High" }`
- Frontend uses Recharts `<LineChart>` to render the trend over time

#### Dashboard Auto-Update (on every prediction)
Both `OcrService.saveOcrData()` and `PredictionService.runAndSavePrediction()` perform an **upsert** on the `dashboard` table using `dashboardRepository.findFirstByOrderByIdAsc()`, creating the row if it doesn't exist and updating it atomically after each operation.

---

### 6. Profile Management

Profile management and account deletion were removed along with the authentication system. There are no user accounts to manage.

---

## Security Architecture

CardioVision no longer ships an authentication layer. The platform runs as an internal workspace with no user accounts, sessions, or tokens. Remaining security-relevant concerns:

| Concern | Implementation |
|---|---|
| **Network Access** | Services communicate over an internal Docker bridge network; nginx acts as the public reverse proxy |
| **Input Validation** | Spring Boot `@Valid` + manual range checks in `OcrService`; AI-service Pydantic models |
| **Secrets** | API keys (e.g. `GROQ_API_KEY`) are passed via environment variables, never inlined into the client bundle |
| **Upload Handling** | Uploaded report files are stored on disk (`UPLOAD_DIR`) and rejected if MIME type is invalid |

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15, React 19, TypeScript, App Router |
| **UI / Styling** | Vanilla CSS (custom design system), Framer Motion, Lucide React |
| **State Management** | TanStack React Query (server state) |
| **Backend (Core)** | Spring Boot 3.3, Java 21, JPA / Hibernate |
| **Backend (AI)** | FastAPI 0.115, Python 3.12, Uvicorn, SQLAlchemy |
| **LLM / AI Framework** | LangChain, LangGraph (ReAct), Groq API (Llama 3), Ollama (local llama3.2) |
| **OCR** | Groq Vision (cloud), EasyOCR (GPU/CPU), Tesseract, PyMuPDF |
| **ML Models** | Scikit-Learn, XGBoost, SHAP, LIME |
| **Database** | PostgreSQL 16 |
| **Package Managers** | `uv` (Python), `pnpm` (JS/TS), Maven Wrapper (Java) |
| **DevOps** | Docker Compose |

---

## Project Structure

```text
Cardiac-Health-Report-Monitoring-Project/
│   ├── .env
│   ├── .env.example
│   ├── .gitignore
│   ├── docker-compose.yml
│   ├── README.md
│   ├── tree.txt
│   ├── AI-Service/
│   │   ├── .gitignore
│   │   ├── .python-version
│   │   ├── Dockerfile
│   │   ├── pyproject.toml
│   │   ├── README.md
│   │   ├── requirements.txt
│   │   ├── uv.lock
│   │   ├── app/
│   │   │   ├── config.py
│   │   │   ├── database.py
│   │   │   ├── main.py
│   │   │   ├── __init__.py
│   │   │   ├── models/
│   │   │   │   ├── db_models.py
│   │   │   │   ├── model_loader.py
│   │   │   │   ├── __init__.py
│   │   │   ├── routers/
│   │   │   │   ├── explain.py
│   │   │   │   ├── health.py
│   │   │   │   ├── models.py
│   │   │   │   ├── ocr.py
│   │   │   │   ├── predict.py
│   │   │   │   ├── rag.py
│   │   │   │   ├── __init__.py
│   │   │   ├── schemas/
│   │   │   │   ├── prediction.py
│   │   │   │   ├── __init__.py
│   │   │   ├── services/
│   │   │   │   ├── explainability.py
│   │   │   │   ├── prediction_service.py
│   │   │   │   ├── __init__.py
│   │   ├── ml_models/
│   │   │   ├── .gitkeep
│   │   │   ├── cardio_best_xgboost_model.pkl
│   │   │   ├── random_forest_model.pkl
│   │   ├── tests/
│   │   │   ├── test_ai_service.py
│   ├── Backend/
│   │   ├── Dockerfile
│   │   ├── mvnw
│   │   ├── mvnw.cmd
│   │   ├── pom.xml
│   │   ├── src/
│   │   │   ├── main/
│   │   │   ├── test/
│   ├── Database/
│   │   ├── cardiovision_schema.sql
│   ├── Datasets/
│   │   ├── cardio_train.csv
│   │   ├── framingham.csv
│   │   ├── heart_disease_uci.csv
│   │   ├── processed_cleveland.csv
│   │   ├── ptbxl_database.csv
│   │   ├── cleaned/
│   │   │   ├── cardio_train_clean.csv
│   │   │   ├── framingham_clean.csv
│   │   │   ├── heart_disease_cleaned.csv
│   │   │   ├── processed_cleveland_clean.csv
│   ├── Docker/
│   │   ├── nginx/
│   │   │   ├── nginx.conf
│   │   │   ├── ssl/
│   │   │   │   ├── .gitkeep
│   │   ├── postgres/
│   │   │   ├── init.sql
│   ├── Frontend/
│   │   ├── .dockerignore
│   │   ├── .gitignore
│   │   ├── Dockerfile
│   │   ├── eslint.config.mjs
│   │   ├── next-env.d.ts
│   │   ├── next.config.ts
│   │   ├── package.json
│   │   ├── pnpm-lock.yaml
│   │   ├── pnpm-workspace.yaml
│   │   ├── postcss.config.mjs
│   │   ├── README.md
│   │   ├── tsconfig.json
│   │   ├── tsconfig.tsbuildinfo
│   │   ├── public/
│   │   │   ├── file.svg
│   │   │   ├── globe.svg
│   │   │   ├── Logo.jpeg
│   │   │   ├── next.svg
│   │   │   ├── vercel.svg
│   │   │   ├── window.svg
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── favicon.ico
│   │   │   │   ├── globals.css
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── page.tsx
│   │   │   ├── components/
│   │   │   │   ├── ChatbotSidebar.tsx
│   │   │   ├── lib/
│   │   │   │   ├── api.ts
│   │   │   │   ├── utils.ts
│   │   │   ├── providers/
│   │   │   │   ├── QueryProvider.tsx
│   │   │   │   ├── ThemeProvider.tsx
│   │   │   ├── services/
│   │   │   │   ├── api.ts
│   ├── ML_Models/
│   │   ├── cardio_best_xgboost_model.pkl
│   │   ├── random_forest_model.pkl
│   │   ├── uci_iot_best_svm_nb_nn_model.pkl
│   ├── PhD_Code/
│   │   ├── Unique_Datasets/
│   │   │   ├── Heart_Disease_IOT.csv
│   │   │   ├── Heart_Disease_Over_Sampled.csv
│   │   │   ├── Heart_Failure_Records.csv
│   │   │   ├── Modified_Sensors_Data.csv
│   │   │   ├── Original_Sensors_Data.csv
│   │   ├── Vaishali_Code_Version_1/
│   │   │   ├── ABO/
│   │   │   │   ├── ABO_LSTM.py
│   │   │   │   ├── ABO_RNN.py
│   │   │   │   ├── ABO_RNN_LSTM.py
│   │   │   │   ├── Feature_Selection.py
│   │   │   │   ├── lstm_feature.npy
│   │   │   │   ├── lstm_testx.npy
│   │   │   │   ├── lstm_testy.npy
│   │   │   │   ├── model_lstm.h5
│   │   │   │   ├── model_rnn.h5
│   │   │   │   ├── model_rnnlstm.h5
│   │   │   │   ├── rnnlstm_feature.npy
│   │   │   │   ├── rnnlstm_testx.npy
│   │   │   │   ├── rnnlstm_testy.npy
│   │   │   │   ├── rnn_feature.npy
│   │   │   │   ├── rnn_testx.npy
│   │   │   │   ├── rnn_testy.npy
│   │   ├── Vaishali_Code_Version_2/
│   │   │   ├── All_Modules_Final_backup_310720 - another dataset/
│   │   ├── Vaishali_Code_Version_3/
│   │   │   ├── CARDIAC_INDEX_PREDICTION/
│   │   │   │   ├── IOT_df1_cardiac_index.csv
│   │   │   ├── DATASET_FOLDER/
│   │   │   │   ├── IOT_df1_cardiac_index.csv
│   │   │   │   ├── IOT_df1_heart_age.csv
│   │   │   │   ├── IOT_df1_heart_diseases.csv
│   │   │   │   ├── IOT_df1_risk_score.csv
│   │   │   ├── Flask_Backend_Code/
│   │   │   ├── HEART_AGE/
│   │   │   ├── HEART_DISEASES/
│   │   │   ├── RISK_SCORE/
│   │   ├── Vaishali_Code_Version_4/
│   │   │   ├── ABO/
│   │   │   │   ├── ABO_LSTM.py
│   │   │   │   ├── ABO_RNN.py
│   │   │   │   ├── ABO_RNN_LSTM.py
│   │   │   │   ├── Feature_Selection.py
│   │   │   ├── Correction Code/
│   │   │   │   ├── main_heart.py
│   │   │   │   ├── PenguinFeature.py
│   │   │   │   ├── trained_model1.h5
│   │   │   │   ├── y_pred11.npy
│   │   │   ├── GA/
│   │   │   │   ├── Feature_Selection.py
│   │   │   │   ├── GA_LSTM.py
│   │   │   │   ├── GA_RNN.py
│   │   │   │   ├── GA_RNN_LSTM.py
│   │   │   ├── LSTM/
│   │   │   │   ├── lstm.py
│   │   │   ├── Main/
│   │   │   │   ├── Main.py
│   │   │   ├── PSO/
│   │   │   │   ├── Feature_Selection.py
│   │   │   │   ├── PSO_LSTM.py
│   │   │   │   ├── PSO_RNN.py
│   │   │   │   ├── PSO_RNN_LSTM.py
│   │   │   ├── RNN/
│   │   │   │   ├── rnn.py
│   │   │   ├── RNN_LSTM/
│   │   │   │   ├── RNN_LSTM.py
│   ├── Project_Info/
│   │   ├── Authentication_Video_Demonstration.mp4
│   │   ├── Original_Thesis.pdf
│   │   ├── Process_Workflow.docx
│   │   ├── Proposed_Features.jpeg
│   │   ├── Role_Division.docx
│   │   ├── Shortened_Thesis.pdf
│   ├── Reports/
│   │   ├── Report_Image_1.jpg
│   │   ├── Report_Image_2.png
│   │   ├── Report_PDF_1.pdf
│   │   ├── Report_PDF_2.pdf
│   ├── Test_Files/
│   │   ├── get_user.py
│   │   ├── test_agent.py
│   │   ├── test_api.py
│   │   ├── test_db.py
│   │   ├── test_ollama.py
```

---

## Database Schema

The platform uses four tables that share the workspace. There is no `users` table — all data is global.

### `ocr_data`

Stores all **23 clinical features** extracted per uploaded report. Supports two distinct ML models.

| Column | Type | Feature Used By |
|---|---|---|
| `id` | SERIAL | PK |
| `age` | NUMERIC | Both |
| `sex` | VARCHAR(10) | RF (as M/F, mapped from 0/1) |
| `chest_pain_type` | NUMERIC | RF (0=typical angina, 1=atypical, 2=non-anginal, 3=asymptomatic) |
| `resting_bp` | NUMERIC | RF |
| `cholesterol` | NUMERIC | Both |
| `fasting_bs` | NUMERIC | RF (0 or 1) |
| `resting_ecg` | NUMERIC | RF (0=normal, 1=ST-T, 2=LVH) |
| `max_hr` | NUMERIC | RF |
| `exercise_angina` | NUMERIC | RF (0 or 1) |
| `oldpeak` | NUMERIC | RF (ST depression) |
| `st_slope` | NUMERIC | RF (0=up, 1=flat, 2=down) |
| `num_major_vessels` | NUMERIC | RF (0–4) |
| `thal` | NUMERIC | RF (0=normal, 1=fixed defect, 2=reversable) |
| `bmi` | NUMERIC | XGBoost (auto-calculated if height+weight provided) |
| `height` | NUMERIC | XGBoost |
| `weight` | NUMERIC | XGBoost |
| `systolic_bp` | NUMERIC | XGBoost |
| `diastolic_bp` | NUMERIC | XGBoost |
| `glucose` | NUMERIC | XGBoost |
| `physical_activity` | NUMERIC | XGBoost (0/1 binary) |
| `pulse_pressure` | NUMERIC | XGBoost (systolic - diastolic) |
| `map` | NUMERIC | XGBoost (Mean Arterial Pressure) |
| `risk_factor_count` | NUMERIC | XGBoost (0–15) |
| `created_at` | TIMESTAMP | |

### `predictions`

Long-term memory for the RAG agent and the source of truth for the dashboard.

| Column | Type | Notes |
|---|---|---|
| `id` | SERIAL | PK |
| `model_used` | VARCHAR | `"xgboost"` or `"random_forest"` |
| `risk_score` | NUMERIC | 0.0–1.0 probability of cardiovascular risk |
| `risk_category` | VARCHAR | `"Low"` / `"Moderate"` / `"High"` / `"Critical"` |
| `confidence_score` | NUMERIC | Model confidence 0.0–1.0 |
| `heart_age` | NUMERIC | Estimated cardiovascular age in years |
| `actions` | TEXT | JSON array of recommendation strings |
| `created_at` | TIMESTAMP | |

### `chat_history`

Short-term memory (rolling window) for the RAG conversational agent.

| Column | Type | Notes |
|---|---|---|
| `id` | SERIAL | PK |
| `role` | VARCHAR | `"user"` or `"ai"` |
| `message` | TEXT | Full message content |
| `timestamp` | TIMESTAMP | |

> Capped at **10 rows** (5 Q&A pairs). On each request, the oldest rows beyond the cap are deleted. This keeps the agent's context window manageable.

### `dashboard`

One row for the whole workspace. Updated automatically on every OCR save and every prediction run.

| Column | Type | Notes |
|---|---|---|
| `id` | SERIAL | PK |
| `report_count` | INTEGER | Total OCR reports saved |
| `prediction_count` | INTEGER | Total ML predictions run |
| `heart_age` | NUMERIC[] | Array of heart_age values across all predictions |
| `severity` | VARCHAR[] | Array of risk_category values across all predictions |
| `time_series` | JSONB | `[{"date": "...", "risk": 0.72, "heart_age": 58, "severity": "High"}, ...]` |
| `plan` | TEXT | `"FREE"` or other plan tiers |
| `created_at` | TIMESTAMP | |

---

## Getting Started

### Prerequisites

- **Python 3.12+** with `uv` package manager
- **Node.js 20+**
- **Java 21** and Maven (bundled via `mvnw`)
- **PostgreSQL 16** running locally on port 5432
- **Ollama** with `llama3.2` model pulled (`ollama run llama3.2`)
- **Groq API Key** (for cloud OCR Vision + LLM fallback)
- **Tesseract OCR** (optional, installed separately on Windows: `choco install tesseract`)

---

### Option A — Manual (Recommended)

**1. Database**

Ensure PostgreSQL is running locally with a database `cardiovision` and use the `cardiovision_schema.sql` inside the Database Folder to create it:
```bash
cd Database
psql -U target_user
-- Enter Password
-- Then Type "CREATE DATABASE cardiovision;"
psql -h target_host -p 5432 -U target_user -d cardiovision -f cardiovision_schema.sql
-- Enter Password 
```

The JPA `ddl-auto: update` setting will create all tables automatically on first Spring Boot startup.

For Backup, After any changes, use the Code Below:
```sql
pg_dump -h target_host -p 5432 -U target_user -d cardiovision --schema-only --no-owner --no-privileges > cardiovision_schema.sql
-- Enter Password
```

**2. AI Service (FastAPI)**
```bash
cd AI-Service
# Install uv (if not already installed)
curl -LsSf https://astral.sh/uv/install.sh | sh

# Create virtual environment and install dependencies
uv venv
uv pip install -r requirements.txt

# Start the AI service
uv run uvicorn app.main:app --reload --port 8000
```

**3. Local LLM (Ollama) — Separate Terminal**
```bash
# First time: pull the model
ollama run llama3.2

# Subsequent runs
ollama serve
```

**4. Core Backend (Spring Boot)**
```bash
cd Backend

# Windows
.\mvnw spring-boot:run

# Linux / Mac
./mvnw spring-boot:run
```

**5. Frontend (Next.js)**
```bash
cd Frontend
pnpm install
pnpm run dev
# If Any Error Occurs, Use Below Commands and Run Above Commands Again
pnpm approve-builds --all
```

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Spring Boot API | http://localhost:8080 |
| FastAPI AI Service | http://localhost:8000 |
| FastAPI Swagger Docs | http://localhost:8000/docs |

---

### Option B — Docker Compose (Under Optimization)

> **Note:** Recommended only for a production-like deployment, not for active development.

```bash
# Copy and configure your environment
cp .env.example .env
# (fill in all required values)

# Start all services
docker-compose up --build
```

---

## Environment Variables

Copy `.env.example` to `.env` in the project root and fill in your values:

```env
# ─── PostgreSQL ───────────────────────────────────────────────────
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=cardiovision
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password

# ─── Spring Boot Backend ──────────────────────────────────────────
BACKEND_PORT=8080
ENCRYPTION_KEY=your-encryption-key-here
UPLOAD_DIR=/app/uploads

# ─── AI Service (FastAPI) ─────────────────────────────────────────
AI_SERVICE_PORT=8000
AI_SERVICE_URL=http://localhost:8000
GROQ_API_KEY=gsk_your_groq_api_key_here  # Enables Groq Vision OCR + Groq LLM

# ─── Frontend (Next.js) ───────────────────────────────────────────
NEXT_PUBLIC_API_URL=http://localhost:8080/api
NEXT_PUBLIC_AI_URL=http://localhost:8000/ai
NEXT_PUBLIC_RAZORPAY_TEST_KEY_ID=your_razorpay_test_key_id
NEXT_PUBLIC_RAZORPAY_TEST_KEY_SECRET=your_razorpay_test_key_secret
```

---

## API Reference

### Spring Boot API (`/api`)

| Method | Path | Description |
|---|---|---|
| `POST` | `/ocr/extract` | Upload report → extract features (multipart) |
| `POST` | `/ocr/save` | Save validated OCR data to DB |
| `POST` | `/predictions/predict` | Run ML prediction |
| `GET` | `/predictions/history` | Get all predictions |
| `GET` | `/predictions/{id}` | Get a single prediction by ID |
| `GET` | `/dashboard/global-summary` | Get workspace-wide aggregate stats |
| `GET` | `/dashboard/summary` | Get dashboard summary (counts, plan, latest values) |
| `GET` | `/dashboard/heart-age-history` | Get time-series chart data |
| `GET` | `/dashboard/charts` | Get risk distribution / top risk factors |
| `POST` | `/chat` | Send chat message (non-streaming) |
| `POST` | `/chat/stream` | Send chat message (SSE streaming) |
| `DELETE` | `/chat/clear` | Clear chat history |

### FastAPI AI Service (`/ai`)

| Method | Path | Description |
|---|---|---|
| `POST` | `/ocr/extract` | Adaptive OCR extraction (multipart) |
| `POST` | `/predict` | Run XGBoost / RF prediction |
| `POST` | `/rag/chat` | LangChain agent chat |
| `POST` | `/rag/chat/stream` | LangChain agent SSE stream |
| `DELETE` | `/rag/chat/clear` | Delete chat history |
| `GET` | `/health` | Health check |

---

## License

MIT — Free for academic and commercial use.
