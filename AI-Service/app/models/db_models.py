from sqlalchemy import Column, String, Integer, Float, DateTime, Text, Numeric
from sqlalchemy.dialects.postgresql import JSONB, ARRAY
from datetime import datetime
from app.database import Base

class OCRData(Base):
    __tablename__ = "ocr_data"
    id = Column(Integer, primary_key=True, autoincrement=True)
    age = Column(Numeric)
    sex = Column(String(10))
    chest_pain_type = Column(Numeric)
    resting_bp = Column(Numeric)
    cholesterol = Column(Numeric)
    fasting_bs = Column(Numeric)
    resting_ecg = Column(Numeric)
    max_hr = Column(Numeric)
    exercise_angina = Column(Numeric)
    oldpeak = Column(Numeric)
    st_slope = Column(Numeric)
    num_major_vessels = Column(Numeric)
    thal = Column(Numeric)
    bmi = Column(Numeric)
    pulse_pressure = Column(Numeric)
    map = Column(Numeric)
    risk_factor_count = Column(Numeric)
    height = Column(Numeric)
    weight = Column(Numeric)
    systolic_bp = Column(Numeric)
    diastolic_bp = Column(Numeric)
    glucose = Column(Numeric)
    physical_activity = Column(Numeric)
    created_at = Column(DateTime, default=datetime.utcnow)

class Prediction(Base):
    __tablename__ = "predictions"
    id = Column(Integer, primary_key=True, autoincrement=True)
    model_used = Column(String(50))
    risk_score = Column(Numeric)
    risk_category = Column(String(50))
    confidence_score = Column(Numeric)
    heart_age = Column(Numeric)
    actions = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class ChatHistory(Base):
    __tablename__ = "chat_history"
    id = Column(Integer, primary_key=True, autoincrement=True)
    role = Column(String(50))
    message = Column(Text)
    timestamp = Column(DateTime, default=datetime.utcnow)

class Dashboard(Base):
    __tablename__ = "dashboard"
    id = Column(Integer, primary_key=True, autoincrement=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    report_count = Column(Integer, default=0)
    prediction_count = Column(Integer, default=0)
    heart_age = Column(ARRAY(Numeric))
    severity = Column(ARRAY(String(50)))
    time_series = Column(JSONB)
    plan = Column(Text)
