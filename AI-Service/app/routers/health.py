"""
CardioVision AI - Health Check Router
"""

from fastapi import APIRouter, Request
from app.schemas.prediction import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check(request: Request):
    """Health check endpoint. Reports the real readiness of the model bundle."""
    model_manager = request.app.state.model_manager
    bundle = model_manager.get_bundle()
    model_keys = [k for k in bundle if hasattr(bundle.get(k), "predict")]

    return HealthResponse(
        status="healthy" if model_keys else "degraded",
        service="CardioVision AI Service",
        version="1.0.0",
        models_loaded=len(model_keys),
        models=model_keys,
    )
