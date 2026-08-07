"""
CardioVision AI - Prediction Service
CVDPredictor: per-domain preprocessors + weighted fusion engine.
"""

import time
import numpy as np
import pandas as pd

from app.schemas.prediction import (
    UCIFeatures, CardioFeatures, ECGFeatures,
    PatientPayload, FusedPredictionResponse,
    UCIResult, CardioResult, ECGResult,
)


# ─────────────────────────────────────────────────────────────
# Domain Preprocessors
# Each function converts the typed Pydantic model into a
# single-row DataFrame aligned to the bundle's feature columns.
# ─────────────────────────────────────────────────────────────

def build_uci_input(uci: UCIFeatures, cols: list) -> pd.DataFrame:
    """
    Build UCI model input DataFrame.
    Handles one-hot encoding for sex, chest_pain_type, restecg, slope, thal
    and generates missingness flags for fields that can be absent.
    """
    sex            = (uci.sex or "").strip().lower()
    cp             = (uci.chest_pain_type or "").strip().lower()
    restecg_val    = (uci.restecg or "").strip().lower()
    slope_val      = (uci.slope or "").strip().lower()
    thal_val       = (uci.thal or "").strip().lower()

    row = {
        # Numeric features (0.0 when missing — flag handles the absence)
        "age":      float(uci.age)      if uci.age      is not None else 0.0,
        "trestbps": float(uci.trestbps) if uci.trestbps is not None else 0.0,
        "chol":     float(uci.chol)     if uci.chol     is not None else 0.0,
        "fbs":      float(uci.fbs)      if uci.fbs      is not None else 0.0,
        "thalch":   float(uci.thalch)   if uci.thalch   is not None else 0.0,
        "exang":    float(uci.exang)    if uci.exang    is not None else 0.0,
        "oldpeak":  float(uci.oldpeak)  if uci.oldpeak  is not None else 0.0,
        "ca":       float(uci.ca)       if uci.ca       is not None else 0.0,

        # Missingness flags
        "slope_missing":   int(uci.slope   is None),
        "ca_missing":      int(uci.ca      is None),
        "thal_missing":    int(uci.thal    is None),
        "chol_missing":    int(uci.chol    is None),
        "trestbps_missing":int(uci.trestbps is None),
        "thalch_missing":  int(uci.thalch  is None),
        "oldpeak_missing": int(uci.oldpeak is None),
        "fbs_missing":     int(uci.fbs     is None),
        "exang_missing":   int(uci.exang   is None),
        "restecg_missing": int(uci.restecg is None),

        # One-hot: sex
        "sex_Male": int(sex in ("male", "m", "1")),

        # One-hot: chest pain type
        "cp_atypical angina": int(cp == "atypical angina"),
        "cp_non-anginal":     int(cp == "non-anginal"),
        "cp_typical angina":  int(cp == "typical angina"),

        # One-hot: restecg
        "restecg_normal":            int(restecg_val == "normal"),
        "restecg_st-t abnormality":  int(restecg_val == "st-t abnormality"),

        # One-hot: slope
        "slope_flat":      int(slope_val == "flat"),
        "slope_upsloping": int(slope_val == "upsloping"),

        # One-hot: thal
        "thal_normal":            int(thal_val == "normal"),
        "thal_reversable defect": int(thal_val == "reversable defect"),
    }

    return pd.DataFrame([row])[cols]


def build_cardio_input(cardio: CardioFeatures, cols: list) -> pd.DataFrame:
    """
    Build Cardio model input DataFrame.
    Simple numeric pass-through; 0 substituted for None (no missingness flags).
    """
    row = {
        "age":               float(cardio.age)               if cardio.age               is not None else 0.0,
        "gender":            int(cardio.gender)               if cardio.gender            is not None else 0,
        "height":            float(cardio.height)             if cardio.height            is not None else 0.0,
        "weight":            float(cardio.weight)             if cardio.weight            is not None else 0.0,
        "systolic_bp":       float(cardio.systolic_bp)        if cardio.systolic_bp       is not None else 0.0,
        "diastolic_bp":      float(cardio.diastolic_bp)       if cardio.diastolic_bp      is not None else 0.0,
        "cholesterol":       int(cardio.cholesterol)          if cardio.cholesterol       is not None else 0,
        "glucose":           int(cardio.glucose)              if cardio.glucose           is not None else 0,
        "smoke":             int(cardio.smoke)                if cardio.smoke             is not None else 0,
        "alcohol":           int(cardio.alcohol)              if cardio.alcohol           is not None else 0,
        "physical_activity": int(cardio.physical_activity)    if cardio.physical_activity is not None else 0,
    }
    return pd.DataFrame([row])[cols]


def build_ecg_input(ecg: ECGFeatures, cols: list) -> pd.DataFrame:
    """
    Build ECG model input DataFrame.
    For each base field: value=float or 0.0, plus a <field>_missing flag.
    """
    base_fields = [
        "heart_rate", "rr_interval", "pr_interval", "qrs_duration",
        "qt_interval", "p_axis", "qrs_axis", "t_axis",
        "age", "sex", "height", "weight", "bmi",
    ]

    row = {}
    for field in base_fields:
        val = getattr(ecg, field, None)
        row[field] = float(val) if val is not None else 0.0
        row[f"{field}_missing"] = 0 if val is not None else 1

    return pd.DataFrame([row])[cols]


# ─────────────────────────────────────────────────────────────
# CVDPredictor — Fusion Engine
# ─────────────────────────────────────────────────────────────

# Model weights for weighted fusion (must sum to 1.0 when all present)
_WEIGHTS = {"uci": 0.45, "cardio": 0.35, "ecg": 0.20}


class CVDPredictor:
    """
    Fused cardiovascular disease predictor.
    Runs each available domain model and combines probabilities
    via normalized weighted average.
    """

    def predict(self, payload: PatientPayload, bundle: dict) -> FusedPredictionResponse:
        start = time.time()
        scores: list[float] = []
        weights: list[float] = []
        models_used: list[str] = []

        uci_result:    UCIResult | None    = None
        cardio_result: CardioResult | None = None
        ecg_result:    ECGResult | None    = None

        # ── UCI ──────────────────────────────────────────────
        if payload.uci is not None:
            X = build_uci_input(payload.uci, bundle["uci_feature_cols"])
            presence_prob = float(bundle["uci_presence_model"].predict_proba(X)[0][1])

            uci_result = UCIResult(presence_prob=round(presence_prob, 4))

            if presence_prob >= 0.5:
                sev_prob = float(bundle["uci_severity_model"].predict_proba(X)[0][1])
                if sev_prob < 0.33:
                    label = "Mild"
                elif sev_prob < 0.66:
                    label = "Moderate"
                else:
                    label = "Severe"
                uci_result.severity_score = round(sev_prob, 4)
                uci_result.severity_label = label

            scores.append(presence_prob)
            weights.append(_WEIGHTS["uci"])
            models_used.append("uci")

        # ── Cardio ───────────────────────────────────────────
        if payload.cardio is not None:
            X = build_cardio_input(payload.cardio, bundle["cardio_feature_cols"])
            cardio_prob = float(bundle["cardio_model"].predict_proba(X)[0][1])
            cardio_result = CardioResult(risk_prob=round(cardio_prob, 4))

            scores.append(cardio_prob)
            weights.append(_WEIGHTS["cardio"])
            models_used.append("cardio")

        # ── ECG ──────────────────────────────────────────────
        if payload.ecg is not None:
            X = build_ecg_input(payload.ecg, bundle["ecg_feature_cols"])
            ecg_prob = float(bundle["ecg_model"].predict_proba(X)[0][1])
            ecg_result = ECGResult(risk_prob=round(ecg_prob, 4))

            scores.append(ecg_prob)
            weights.append(_WEIGHTS["ecg"])
            models_used.append("ecg")

        # ── Fusion ───────────────────────────────────────────
        total_w = sum(weights)
        fused = sum(s * w for s, w in zip(scores, weights)) / total_w if total_w else 0.0
        fused = round(fused, 4)

        if fused < 0.25:
            category = "LOW"
        elif fused < 0.50:
            category = "MODERATE"
        elif fused < 0.75:
            category = "HIGH"
        else:
            category = "CRITICAL"

        elapsed_ms = int((time.time() - start) * 1000)

        # Additional raw fields to match notebook format exactly
        uci_presence_probability = None
        uci_presence_label = None
        if uci_result:
            uci_presence_probability = uci_result.presence_prob
            uci_presence_label = "present" if uci_result.presence_prob >= 0.5 else "absent"
            
        cardio_probability = None
        cardio_label = None
        if cardio_result:
            cardio_probability = cardio_result.risk_prob
            cardio_label = "present" if cardio_result.risk_prob >= 0.5 else "absent"
            
        ecg_probability = None
        ecg_label = None
        if ecg_result:
            ecg_probability = ecg_result.risk_prob
            ecg_label = "present" if ecg_result.risk_prob >= 0.5 else "absent"
            
        # Compute chronological age from whatever payload had it
        chronological_age = None
        if payload.uci and payload.uci.age is not None:
            chronological_age = int(payload.uci.age)
        elif payload.cardio and payload.cardio.age is not None:
            chronological_age = int(payload.cardio.age)
        elif payload.ecg and payload.ecg.age is not None:
            chronological_age = int(payload.ecg.age)

        return FusedPredictionResponse(
            fused_risk_score=fused,
            fused_risk_category=category,
            heart_disease_present=fused >= 0.5,
            models_used=models_used,
            prediction_time_ms=elapsed_ms,
            uci_result=uci_result,
            cardio_result=cardio_result,
            ecg_result=ecg_result,
            uci_presence_probability=uci_presence_probability,
            uci_presence_label=uci_presence_label,
            cardio_probability=cardio_probability,
            cardio_label=cardio_label,
            ecg_probability=ecg_probability,
            ecg_label=ecg_label,
            chronological_age=chronological_age
        )


# ─────────────────────────────────────────────────────────────
# Clinical Recommendations (unchanged utility)
# ─────────────────────────────────────────────────────────────

def generate_recommendations(risk_category: str, features: dict) -> list[dict]:
    """Generate clinical recommendations based on risk level and features."""
    recommendations = []

    recommendations.append({
        "title": "Regular Health Monitoring",
        "description": "Schedule regular cardiovascular health checkups with your healthcare provider.",
        "priority": "MEDIUM",
        "icon": "stethoscope",
    })

    if risk_category in ("HIGH", "CRITICAL"):
        recommendations.insert(0, {
            "title": "⚠️ Immediate Medical Consultation",
            "description": "Your risk score indicates elevated cardiovascular risk. Please consult a cardiologist as soon as possible.",
            "priority": "CRITICAL",
            "icon": "alert-triangle",
        })

    chol = features.get("chol") or features.get("cholesterol")
    if chol and float(chol) > 240:
        recommendations.append({
            "title": "Cholesterol Management",
            "description": f"Your cholesterol ({chol} mg/dL) is above optimal. Consider dietary changes and discuss statin therapy.",
            "priority": "HIGH",
            "icon": "heart",
        })

    sbp = features.get("trestbps") or features.get("systolic_bp")
    if sbp and float(sbp) > 140:
        recommendations.append({
            "title": "Blood Pressure Control",
            "description": f"Your blood pressure ({sbp} mmHg) is elevated. Monitor daily and reduce sodium intake.",
            "priority": "HIGH",
            "icon": "activity",
        })

    recommendations.append({
        "title": "Heart-Healthy Diet",
        "description": "Follow a Mediterranean or DASH diet rich in fruits, vegetables, whole grains, and omega-3 fatty acids.",
        "priority": "MEDIUM",
        "icon": "apple",
    })

    return recommendations
