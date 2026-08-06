# User Manual

Welcome to the CardioVision Analytics User Manual. This guide will walk you through the essential features of the platform.

## 1. Getting Started

CardioVision runs as a single shared workspace — no account or login is required. Open the app and go straight to the Dashboard.

## 2. The Dashboard

You will be directed to the Dashboard. Here you will see:
- **Summary Cards**: At-a-glance metrics like Total Reports, Total Predictions, and the latest Severity and Heart Age.
- **Time-Series Graphs**: Visualisations of how the workspace's cardiovascular metrics (e.g., Heart Age, Risk Score) have changed over time.

## 3. Uploading Medical Reports (OCR)

CardioVision can automatically extract data from your medical reports.

1. Navigate to the **Upload OCR** page.
2. Upload a PDF or Image (JPEG, PNG) of your lab report.
3. Our AI pipeline will process the document.
4. **Important**: The extracted data will appear in an editable form. **You must review this data.** Ensure that the AI correctly identified all values. 
5. Once verified, click **Save & Predict**.

## 4. Viewing Predictions

After saving your clinical data, our Machine Learning models will generate a prediction report:
- **Risk Score**: A percentage indicating your likelihood of cardiovascular events.
- **Confidence**: How confident the AI is in its prediction.
- **Heart Age**: An estimated biological age of your heart based on your metrics.
- **Recommendations**: Personalised lifestyle and clinical recommendations based on the results.

## 5. RAG Chatbot (Your AI Doctor)

Have questions about the reports? Use the **Chat** interface.
- Ask questions like, *"Why is cholesterol considered high based on the last report?"*
- The Chatbot is context-aware; it references the workspace's predictions and uploaded data.
- It will cite specific metrics when providing advice.

## 6. Workspace Data

All reports, predictions, and chat history live in a single shared workspace. There is no per-user data or profile management.
