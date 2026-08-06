"""
CardioVision AI - AI Service Unit & Integration Tests

Covers:
  - Health / models endpoints
  - Fused prediction contract (PatientPayload -> FusedPredictionResponse)

To run: pip install -r requirements.txt && pytest tests/
"""

import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app

PATIENT_PAYLOAD = {
    "uci": {
        "age": 55,
        "sex": "Male",
        "chest_pain_type": "atypical angina",
        "trestbps": 130,
        "chol": 220,
        "fbs": 0,
        "restecg": "normal",
        "thalch": 150,
        "exang": 0,
        "oldpeak": 1.5,
        "slope": "flat",
        "ca": 0,
        "thal": "fixed defect",
    },
    "ecg": {"age": 55, "sex": 1, "bmi": 27.0},
}


def test_health_endpoint():
    with TestClient(app) as test_client:
        response = test_client.get("/ai/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] in ("healthy", "degraded")
        assert "models" in data
        assert "models_loaded" in data


def test_health_is_degraded_without_models():
    with TestClient(app) as test_client:
        test_client.app.state.model_manager.unload_all_models()
        data = test_client.get("/ai/health").json()
        assert data["status"] == "degraded"
        assert data["models_loaded"] == 0


def test_list_models():
    with TestClient(app) as test_client:
        assert test_client.get("/ai/models").status_code == 200


def test_predict_rejects_empty_panels():
    with TestClient(app) as test_client:
        response = test_client.post("/ai/predict", json={})
        assert response.status_code == 400


@pytest.mark.skipif(
    not __import__("pathlib").Path(settings.MODEL_DIR).joinpath("all_models_bundle.joblib").exists(),
    reason="ML model bundle not present",
)
def test_predict_fused_contract():
    with TestClient(app) as test_client:
        response = test_client.post("/ai/predict", json=PATIENT_PAYLOAD)
        assert response.status_code == 200
        data = response.json()
        assert "fused_risk_score" in data
        assert data["fused_risk_category"] in ["LOW", "MODERATE", "HIGH", "CRITICAL"]
        assert "models_used" in data
        assert "uci_result" in data
        assert "ecg_result" in data
        assert 0.0 <= data["fused_risk_score"] <= 1.0
