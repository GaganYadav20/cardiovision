"""
CardioVision AI - Pydantic Schemas
Typed, domain-separated patient input and fused prediction response.
"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional


# ─────────────────────────────────────────────────────────────
# Domain Input Schemas
# All fields are Optional[float/str] — strict None passthrough,
# no default imputation. Missingness flags are computed in service.
# ─────────────────────────────────────────────────────────────

class UCIFeatures(BaseModel):
    """
    UCI Heart Disease clinical exam features.
    Categorical fields accept string labels (e.g. sex='Male').
    Missing fields are passed as None — the model handles missingness internally.
    """
    model_config = ConfigDict(protected_namespaces=())

    age:              Optional[float] = None
    sex:              Optional[str]   = Field(None, description="'Male' or 'Female'")
    chest_pain_type:  Optional[str]   = Field(None, description="'typical angina' | 'atypical angina' | 'non-anginal' | 'asymptomatic'")
    trestbps:         Optional[float] = Field(None, description="Resting blood pressure (mmHg)")
    chol:             Optional[float] = Field(None, description="Serum cholesterol (mg/dL)")
    fbs:              Optional[float] = Field(None, description="Fasting blood sugar > 120 mg/dL (0/1)")
    restecg:          Optional[str]   = Field(None, description="'normal' | 'st-t abnormality' | 'left ventricular hypertrophy'")
    thalch:           Optional[float] = Field(None, description="Max heart rate achieved")
    exang:            Optional[float] = Field(None, description="Exercise-induced angina (0/1)")
    oldpeak:          Optional[float] = Field(None, description="ST depression induced by exercise")
    slope:            Optional[str]   = Field(None, description="'upsloping' | 'flat' | 'downsloping'")
    ca:               Optional[float] = Field(None, description="Number of major vessels (0–3)")
    thal:             Optional[str]   = Field(None, description="'normal' | 'fixed defect' | 'reversable defect'")


class CardioFeatures(BaseModel):
    """
    Cardiovascular risk factor features (Cardio Train dataset).
    """
    model_config = ConfigDict(protected_namespaces=())

    age:               Optional[float] = Field(None, description="Age in years")
    gender:            Optional[int]   = Field(None, description="1 = Male, 2 = Female")
    height:            Optional[float] = Field(None, description="Height in cm")
    weight:            Optional[float] = Field(None, description="Weight in kg")
    systolic_bp:       Optional[float] = Field(None, description="Systolic blood pressure (mmHg)")
    diastolic_bp:      Optional[float] = Field(None, description="Diastolic blood pressure (mmHg)")
    cholesterol:       Optional[int]   = Field(None, description="1=normal, 2=above normal, 3=well above normal")
    glucose:           Optional[int]   = Field(None, description="1=normal, 2=above normal, 3=well above normal")
    smoke:             Optional[int]   = Field(None, description="Smoker (0/1)")
    alcohol:           Optional[int]   = Field(None, description="Alcohol intake (0/1)")
    physical_activity: Optional[int]   = Field(None, description="Physically active (0/1)")


class ECGFeatures(BaseModel):
    """
    ECG waveform summary features.
    Missing fields → value=0.0 + missingness flag=1 for the model.
    """
    model_config = ConfigDict(protected_namespaces=())

    heart_rate:   Optional[float] = None
    rr_interval:  Optional[float] = Field(None, description="RR interval (ms)")
    pr_interval:  Optional[float] = Field(None, description="PR interval (ms)")
    qrs_duration: Optional[float] = Field(None, description="QRS duration (ms)")
    qt_interval:  Optional[float] = Field(None, description="QT interval (ms)")
    p_axis:       Optional[float] = Field(None, description="P wave axis (degrees)")
    qrs_axis:     Optional[float] = Field(None, description="QRS axis (degrees)")
    t_axis:       Optional[float] = Field(None, description="T wave axis (degrees)")
    age:          Optional[float] = None
    sex:          Optional[float] = Field(None, description="0=Female, 1=Male")
    height:       Optional[float] = None
    weight:       Optional[float] = None
    bmi:          Optional[float] = None


# ─────────────────────────────────────────────────────────────
# Wrapped Patient Payload
# ─────────────────────────────────────────────────────────────

class PatientPayload(BaseModel):
    """
    Top-level patient payload. At least one domain must be provided.
    Panels are independent — submit one, two, or all three.
    """
    uci:    Optional[UCIFeatures]    = None
    cardio: Optional[CardioFeatures] = None
    ecg:    Optional[ECGFeatures]    = None


# ─────────────────────────────────────────────────────────────
# Per-domain Result Models
# ─────────────────────────────────────────────────────────────

class UCIResult(BaseModel):
    presence_prob:  float
    severity_score: Optional[float] = Field(None, description="Only present when disease is positive")
    severity_label: Optional[str]   = Field(None, description="'Mild' | 'Moderate' | 'Severe'")


class CardioResult(BaseModel):
    risk_prob: float


class ECGResult(BaseModel):
    risk_prob: float


# ─────────────────────────────────────────────────────────────
# Fused Prediction Response
# ─────────────────────────────────────────────────────────────

class FusedPredictionResponse(BaseModel):
    """Unified fused prediction from all available domain models."""
    model_config = ConfigDict(protected_namespaces=())

    fused_risk_score:    float
    fused_risk_category: str   = Field(..., description="LOW | MODERATE | HIGH | CRITICAL")
    heart_disease_present: bool
    models_used:         list[str]
    prediction_time_ms:  int

    uci_result:    Optional[UCIResult]    = None
    cardio_result: Optional[CardioResult] = None
    ecg_result:    Optional[ECGResult]    = None

    # Fields specifically requested to match notebook output
    uci_presence_probability: Optional[float] = None
    uci_presence_label: Optional[str] = None
    cardio_probability: Optional[float] = None
    cardio_label: Optional[str] = None
    ecg_probability: Optional[float] = None
    ecg_label: Optional[str] = None
    chronological_age: Optional[int] = None


# ─────────────────────────────────────────────────────────────
# Unchanged supporting schemas (OCR, Explain, Health, ModelInfo)
# ─────────────────────────────────────────────────────────────

class OCRInput(BaseModel):
    file_path: Optional[str] = None
    file_type: Optional[str] = None


class OCROutput(BaseModel):
    extracted_features: dict
    confidence: float
    raw_text: str
    warnings: list[str] = Field(default_factory=list)


class ExplainInput(BaseModel):
    model_config = ConfigDict(protected_namespaces=())
    features: dict
    model_name: str = "uci_presence_model"
    explanation_type: str = Field(default="all", description="Type: shap, lime, or all")


class ExplainOutput(BaseModel):
    shap_values: dict = Field(default_factory=dict)
    lime_values: dict = Field(default_factory=dict)
    feature_importance: list[dict] = Field(default_factory=list)
    waterfall_data: list[dict] = Field(default_factory=list)
    force_plot_data: dict = Field(default_factory=dict)


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    models_loaded: int
    models: list[str]


class ModelInfo(BaseModel):
    name: str
    version: str
    type: str
    description: str
    loaded: bool
    metrics: Optional[dict] = None
