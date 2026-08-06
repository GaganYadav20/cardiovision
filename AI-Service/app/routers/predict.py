"""
CardioVision AI - Prediction Router
POST /ai/predict — accepts PatientPayload, returns FusedPredictionResponse.
"""

from fastapi import APIRouter, Request, HTTPException

from app.schemas.prediction import PatientPayload, FusedPredictionResponse
from app.services.prediction_service import CVDPredictor

router = APIRouter()
_predictor = CVDPredictor()


@router.post("/predict", response_model=FusedPredictionResponse)
async def run_prediction(request: Request, payload: PatientPayload):
    """
    Fused cardiovascular disease risk prediction.

    Submit patient data across one, two, or all three clinical panels:
    - **uci**    — UCI clinical exam (28 features, presence + severity)
    - **cardio** — Cardio risk factors (11 features)
    - **ecg**    — ECG waveform summaries (26 features)

    At least one panel must be provided. Results from available panels
    are combined via normalized weighted average (UCI 45%, Cardio 35%, ECG 20%).

    The **severity** field in `uci_result` is only included when the UCI
    presence model predicts heart disease (presence_prob ≥ 0.5).
    """
    # Validate: at least one domain must be present
    if payload.uci is None and payload.cardio is None and payload.ecg is None:
        raise HTTPException(
            status_code=400,
            detail="At least one clinical panel (uci, cardio, or ecg) must be provided."
        )

    bundle = request.app.state.model_manager.get_bundle()

    if not bundle:
        raise HTTPException(
            status_code=503,
            detail="ML models are not loaded. Check server startup logs."
        )

    try:
        result = _predictor.predict(payload, bundle)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")
