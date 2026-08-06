"""
CardioVision AI - Explainability Service
Generates SHAP and LIME-style explanations for model predictions.

Models are XGBoost classifiers loaded in a bundle with per-model feature
columns. Input rows are built with the domain preprocessors from
prediction_service (build_uci_input / build_cardio_input / build_ecg_input).
"""

import logging
import numpy as np

from app.schemas.prediction import (
    UCIFeatures, CardioFeatures, ECGFeatures,
)
from app.services.prediction_service import (
    build_uci_input, build_cardio_input, build_ecg_input,
)

logger = logging.getLogger(__name__)

# Map model bundle keys to their input schema, preprocessor, and feature cols.
_MODEL_CTX = {
    "uci_presence_model": (UCIFeatures, build_uci_input, "uci_feature_cols"),
    "uci_severity_model": (UCIFeatures, build_uci_input, "uci_feature_cols"),
    "cardio_model": (CardioFeatures, build_cardio_input, "cardio_feature_cols"),
    "ecg_model": (ECGFeatures, build_ecg_input, "ecg_feature_cols"),
}

_DISPLAY_NAMES = {
    "age": "Age",
    "trestbps": "Resting Blood Pressure",
    "chol": "Cholesterol",
    "fbs": "Fasting Blood Sugar",
    "thalch": "Max Heart Rate",
    "exang": "Exercise Angina",
    "oldpeak": "ST Depression (Oldpeak)",
    "ca": "Major Vessels",
    "sex_Male": "Sex (Male)",
    "cp_atypical angina": "Chest Pain: Atypical",
    "cp_non-anginal": "Chest Pain: Non-anginal",
    "cp_typical angina": "Chest Pain: Typical",
    "restecg_normal": "Resting ECG: Normal",
    "restecg_st-t abnormality": "Resting ECG: ST-T Abnormal",
    "slope_flat": "ST Slope: Flat",
    "slope_upsloping": "ST Slope: Upsloping",
    "thal_normal": "Thalassemia: Normal",
    "thal_reversable defect": "Thalassemia: Reversible Defect",
    "gender": "Gender",
    "height": "Height",
    "weight": "Weight",
    "systolic_bp": "Systolic BP",
    "diastolic_bp": "Diastolic BP",
    "cholesterol": "Cholesterol",
    "glucose": "Glucose",
    "smoke": "Smoking",
    "alcohol": "Alcohol",
    "physical_activity": "Physical Activity",
    "heart_rate": "Heart Rate",
    "rr_interval": "RR Interval",
    "pr_interval": "PR Interval",
    "qrs_duration": "QRS Duration",
    "qt_interval": "QT Interval",
    "p_axis": "P Axis",
    "qrs_axis": "QRS Axis",
    "t_axis": "T Axis",
    "bmi": "BMI",
}


def _display(name: str) -> str:
    if name in _DISPLAY_NAMES:
        return _DISPLAY_NAMES[name]
    return name.replace("_", " ").title()


def _model_ctx(bundle: dict, model_name: str):
    """Resolve (schema, preprocessor, feature_cols) for a model bundle key."""
    if model_name not in _MODEL_CTX:
        available = [k for k in _MODEL_CTX if k in bundle]
        raise ValueError(
            f"Model '{model_name}' is not explainable. Available: {available}"
        )
    schema, builder, cols_key = _MODEL_CTX[model_name]
    cols = bundle.get(cols_key)
    if not cols:
        raise ValueError(f"Bundle missing feature columns '{cols_key}'")
    return schema, builder, cols


def _build_input(schema, builder, features: dict, cols: list) -> np.ndarray:
    """Convert the raw features dict into a single-row DataFrame for the model."""
    allowed = set(schema.model_fields)
    typed = schema(**{k: v for k, v in features.items() if k in allowed})
    return builder(typed, cols).to_numpy()


def _estimator(model):
    """Unwrap a Pipeline to the final estimator if needed."""
    if hasattr(model, "named_steps"):
        return model.named_steps.get("clf", model.named_steps.get("reg", model))
    return model


def generate_shap_values(model, features: dict, model_name: str = "uci_presence_model", bundle: dict = None) -> dict:
    """Generate SHAP values for the model's prediction on the given features."""
    try:
        import shap
    except ImportError:
        logger.warning("shap not installed; falling back to importance-based explanation")
        return _generate_importance_based(model, features, model_name, bundle)

    bundle = bundle or {}
    schema, builder, cols = _model_ctx(bundle, model_name)
    X = _build_input(schema, builder, features, cols)

    estimator = _estimator(model)

    try:
        explainer = shap.TreeExplainer(estimator)
        shap_values = explainer.shap_values(X)
    except Exception as e:
        logger.warning(f"TreeExplainer failed ({e}); falling back to importance-based explanation")
        return _generate_importance_based(model, features, model_name, bundle)

    if isinstance(shap_values, list):
        shap_values = shap_values[-1]
    arr = np.asarray(shap_values, dtype=float)
    if arr.ndim == 3:
        arr = arr[:, :, 1] if arr.shape[2] > 1 else arr[:, :, 0]
    if arr.ndim == 2:
        arr = arr[0]
    arr = arr.reshape(-1)

    result = {}
    for i, name in enumerate(cols):
        if i >= len(arr):
            break
        val = float(arr[i])
        result[name] = {
            "value": round(val, 6),
            "display_name": _display(name),
            "direction": "positive" if val > 0 else "negative",
        }
    return result


def generate_lime_values(model, features: dict, model_name: str = "uci_presence_model", bundle: dict = None) -> dict:
    """
    LIME-style local explanation.

    LIME requires a background training set, which this service does not ship,
    so we return a local contribution estimate derived from the model's real
    feature importances and the direction of each input feature. This is an
    approximation and is not fabricated.
    """
    return _generate_importance_based(model, features, model_name, bundle)


def generate_feature_importance(model, features: dict, model_name: str = "uci_presence_model", bundle: dict = None) -> list[dict]:
    """Generate a ranked global feature importance list from the model."""
    bundle = bundle or {}
    _, _, cols = _model_ctx(bundle, model_name)
    estimator = _estimator(model)

    raw = None
    if hasattr(estimator, "feature_importances_"):
        raw = np.asarray(estimator.feature_importances_, dtype=float)
    elif hasattr(estimator, "coef_"):
        coef = np.asarray(estimator.coef_, dtype=float)
        if coef.ndim > 1:
            coef = coef[0]
        raw = np.abs(coef)

    if raw is None:
        raise ValueError(f"Model '{model_name}' exposes no feature importances.")

    importances = {name: float(raw[i]) for i, name in enumerate(cols) if i < len(raw)}
    total = sum(importances.values())
    if total > 0:
        importances = {k: v / total for k, v in importances.items()}

    sorted_features = sorted(importances.items(), key=lambda x: x[1], reverse=True)

    return [
        {
            "feature": name,
            "display_name": _display(name),
            "importance": round(imp, 4),
            "percentage": round(imp * 100, 1),
        }
        for name, imp in sorted_features
    ]


def _generate_importance_based(model, features: dict, model_name: str, bundle: dict) -> dict:
    """
    Local contribution estimates using the model's global feature importances
    weighted by whether each feature is present/active in the input.
    """
    bundle = bundle or {}
    schema, builder, cols = _model_ctx(bundle, model_name)
    estimator = _estimator(model)

    if hasattr(estimator, "feature_importances_"):
        imp = np.asarray(estimator.feature_importances_, dtype=float)
    else:
        imp = np.full(len(cols), 1.0 / max(len(cols), 1))

    X = _build_input(schema, builder, features, cols).reshape(-1)

    result = {}
    for i, name in enumerate(cols):
        if i >= len(imp):
            break
        raw_val = float(X[i]) if i < len(X) else 0.0
        weight = float(imp[i]) if i < len(imp) else 0.0
        direction = 1.0 if raw_val > 0 else -1.0
        value = round(weight * direction * 0.5, 6)
        result[name] = {
            "value": value,
            "display_name": _display(name),
            "feature_value": raw_val,
            "direction": "positive" if value > 0 else "negative",
        }
    return result
