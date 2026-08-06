# CardioVision Analytics Documentation

Welcome to the official documentation for **CardioVision Analytics**! 

CardioVision Analytics is a full-stack, enterprise-grade AI platform designed to predict and monitor cardiac health risks. It bridges the gap between raw medical reports and actionable, patient-friendly insights by combining specialised microservices with cutting-edge LLM pipelines.

## Documentation Structure

This documentation hub is divided into the following sections:

- **[Architecture & System Design](architecture.md)**: Deep dive into the microservices, logic flows, and database schemas.
- **[User Manual](user-manual.md)**: Guide for end-users on how to use the web application, upload reports, and interact with the AI assistant.
- **[Administrator Manual](admin-manual.md)**: Guide on how to deploy, configure, and maintain the CardioVision platform.
- **[API Reference](api-reference.md)**: Information about the Swagger and OpenAPI documentation for backend services.

## Key Features

- **Smart OCR Extraction**: Groq Vision and EasyOCR pipeline to extract clinical features from medical reports.
- **Human-in-the-Loop Validation**: Review and correct extracted data before it's saved.
- **Dual-Model ML Prediction**: XGBoost and Random Forest models for risk score and heart age estimation.
- **RAG-Powered AI Doctor**: LangChain agent for personalised, contextual health insights.
- **Shared Workspace**: No accounts or logins — all reports, predictions, and chat history live in a single global workspace.

---

**Get Started** by navigating to the [Architecture](architecture.md) section to understand how the platform works, or check the [Admin Manual](admin-manual.md) to set up your local environment!
