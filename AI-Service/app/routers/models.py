"""
CardioVision AI - Models Router
"""

from fastapi import APIRouter, Request, HTTPException
from app.schemas.prediction import ModelInfo

router = APIRouter()

# Maps each model to its own feature-column key in the bundle so that
# feature importances are labeled with the correct feature names.
_MODEL_FEATURE_COLS = {
    "uci_presence_model": "uci_feature_cols",
    "uci_severity_model": "uci_feature_cols",
    "cardio_model": "cardio_feature_cols",
    "ecg_model": "ecg_feature_cols",
}


@router.get("/models", response_model=list[ModelInfo])
async def list_models(request: Request):
    """List all available ML models and their status."""
    model_manager = request.app.state.model_manager
    models = model_manager.list_models()
    return [ModelInfo(**m) for m in models]


@router.get("/models/{model_name}")
async def get_model_info(request: Request, model_name: str):
    """Get detailed information about a specific model."""
    model_manager = request.app.state.model_manager
    info = model_manager.get_model_info(model_name)

    if not info:
        raise HTTPException(status_code=404, detail=f"Model '{model_name}' not found")

    bundle = model_manager.get_bundle()

    # Get feature importances if available
    model = model_manager.get_model(model_name)
    importances = {}

    try:
        estimator = model
        if hasattr(model, "named_steps"):
            estimator = model.named_steps.get("clf", model.named_steps.get("reg", model))

        if hasattr(estimator, "feature_importances_"):
            col_key = _MODEL_FEATURE_COLS.get(model_name)
            feature_names = bundle.get(col_key) or []
            for i, name in enumerate(feature_names):
                if i < len(estimator.feature_importances_):
                    importances[name] = round(float(estimator.feature_importances_[i]), 4)
    except Exception:
        pass

    return {
        **info,
        "loaded": model_name in bundle,
        "feature_importances": importances,
    }
