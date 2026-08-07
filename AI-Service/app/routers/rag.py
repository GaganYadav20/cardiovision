"""
CardioVision AI - RAG Router
Implements LangChain-based conversational AI for cardiac health insights.
Provides standard and Server-Sent Events (SSE) streaming chat endpoints.
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db, engine, SessionLocal
from app.models.db_models import OCRData, Prediction, ChatHistory
from app.config import settings
from app.security import verify_token
from uuid import UUID

# Langchain imports
from langchain_groq import ChatGroq
from langchain_ollama import ChatOllama
from langgraph.prebuilt import create_react_agent
from langchain.tools import tool
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
import json
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    reply: str

def create_agent_tools(user_id: UUID):
    @tool
    def get_my_ocr_data() -> str:
        """Fetch all OCR extracted patient health data."""
        with Session(engine) as session:
            try:
                records = session.query(OCRData).filter(OCRData.user_id == user_id).order_by(OCRData.created_at.desc()).all()
                if not records:
                    return "No OCR data found."
                result = []
                for record in records:
                    result.append({
                        "age": float(record.age) if record.age else None,
                        "gender": record.sex,
                        "height": float(record.height) if record.height else None,
                        "weight": float(record.weight) if record.weight else None,
                        "systolic_bp": float(record.systolic_bp) if record.systolic_bp else None,
                        "diastolic_bp": float(record.diastolic_bp) if record.diastolic_bp else None,
                        "cholesterol": float(record.cholesterol) if record.cholesterol else None,
                        "glucose": float(record.glucose) if record.glucose else None,
                        "physical_activity": float(record.physical_activity) if record.physical_activity else None,
                        "chest_pain_type": float(record.chest_pain_type) if record.chest_pain_type else None,
                        "max_hr": float(record.max_hr) if record.max_hr else None,
                        "exercise_angina": float(record.exercise_angina) if record.exercise_angina else None,
                        "oldpeak": float(record.oldpeak) if record.oldpeak else None,
                        "st_slope": float(record.st_slope) if record.st_slope else None,
                        "num_major_vessels": float(record.num_major_vessels) if record.num_major_vessels else None,
                        "thal": float(record.thal) if record.thal else None,
                        "bmi": float(record.bmi) if record.bmi else None,
                        "pulse_pressure": float(record.pulse_pressure) if record.pulse_pressure else None,
                        "map": float(record.map) if record.map else None,
                        "risk_factor_count": float(record.risk_factor_count) if record.risk_factor_count else None,
                        "created_at": record.created_at
                    })
                return json.dumps(result, default=str)
            except Exception as e:
                return str(e)

    @tool
    def get_my_predictions() -> str:
        """Fetch all previous cardiac risk predictions and their severity."""
        with Session(engine) as session:
            try:
                records = session.query(Prediction).filter(Prediction.user_id == user_id).order_by(Prediction.created_at.desc()).all()
                if not records:
                    return "No predictions found."
                result = []
                for record in records:
                    result.append({
                        "model_used": record.model_used,
                        "risk_score": float(record.risk_score) if record.risk_score else None,
                        "risk_category": record.risk_category,
                        "confidence_score": float(record.confidence_score) if record.confidence_score else None,
                        "heart_age": float(record.heart_age) if record.heart_age else None,
                        "actions": record.actions,
                        "created_at": record.created_at
                    })
                return json.dumps(result, default=str)
            except Exception as e:
                return str(e)

    return [get_my_ocr_data, get_my_predictions]

@router.post("/chat", response_model=ChatResponse)
async def chat_with_agent(request: ChatRequest, user_id: UUID = Depends(verify_token), db: Session = Depends(get_db)):
    try:
        llm = ChatOllama(model="llama3.2", temperature=0, streaming=True)
    except Exception as e:
        logger.warning("Ollama not available, falling back to Groq")
        if not settings.GROQ_API_KEY:
            raise HTTPException(status_code=500, detail="GROQ_API_KEY not set and Ollama failed")
        llm = ChatGroq(model="llama-3.2-90b-text-preview", temperature=0, streaming=True)

    system_message = SystemMessage(content="You are an AI cardiologist assistant. Use the `get_my_ocr_data` tool to fetch the latest health data and the `get_my_predictions` tool to fetch past prediction history. IMPORTANT: NEVER mention or reveal internal database IDs in your response.")

    agent = create_react_agent(llm, create_agent_tools(user_id), prompt=system_message)

    history_records = db.query(ChatHistory).filter(ChatHistory.user_id == user_id).order_by(ChatHistory.timestamp.asc()).all()
    if len(history_records) > 5:
        history_records = history_records[-5:]

    chat_history = []
    for msg in history_records:
        if msg.role == "user":
            chat_history.append(HumanMessage(content=msg.message))
        else:
            chat_history.append(AIMessage(content=msg.message))
    
    chat_history.append(HumanMessage(content=request.message))

    user_msg_db = ChatHistory(user_id=user_id, role="user", message=request.message)
    db.add(user_msg_db)
    db.commit()

    try:
        response = agent.invoke({"messages": chat_history})
        reply = response["messages"][-1].content
    except Exception as e:
        logger.error(f"Agent invocation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI Agent error: {str(e)}")
    
    ai_msg_db = ChatHistory(user_id=user_id, role="ai", message=reply)
    db.add(ai_msg_db)
    db.commit()

    all_records = db.query(ChatHistory).filter(ChatHistory.user_id == user_id).order_by(ChatHistory.timestamp.desc()).all()
    if len(all_records) > 10:
        for old_record in all_records[10:]:
            db.delete(old_record)
        db.commit()

    return ChatResponse(reply=reply)

@router.delete("/chat/clear")
async def clear_chat_history(user_id: UUID = Depends(verify_token), db: Session = Depends(get_db)):
    try:
        db.query(ChatHistory).filter(ChatHistory.user_id == user_id).delete()
        db.commit()
        return {"message": "Chat history cleared successfully"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

from fastapi.responses import StreamingResponse

@router.post("/chat/stream")
async def stream_chat_with_agent(request: ChatRequest, user_id: UUID = Depends(verify_token), db: Session = Depends(get_db)):
    try:
        llm = ChatOllama(model="llama3.2", temperature=0, streaming=True)
    except Exception as e:
        logger.warning("Ollama not available, falling back to Groq")
        if not settings.GROQ_API_KEY:
            raise HTTPException(status_code=500, detail="GROQ_API_KEY not set and Ollama failed")
        llm = ChatGroq(model="llama-3.2-90b-text-preview", temperature=0, streaming=True)

    system_message = SystemMessage(content="You are an AI cardiologist assistant. Use the `get_my_ocr_data` tool to fetch the latest health data and the `get_my_predictions` tool to fetch past prediction history. IMPORTANT: NEVER mention or reveal internal database IDs in your response.")

    agent = create_react_agent(llm, create_agent_tools(user_id), prompt=system_message)

    history_records = db.query(ChatHistory).filter(ChatHistory.user_id == user_id).order_by(ChatHistory.timestamp.asc()).all()
    if len(history_records) > 5:
        history_records = history_records[-5:]

    chat_history = []
    for msg in history_records:
        if msg.role == "user":
            chat_history.append(HumanMessage(content=msg.message))
        else:
            chat_history.append(AIMessage(content=msg.message))
    
    chat_history.append(HumanMessage(content=request.message))

    user_msg_db = ChatHistory(user_id=user_id, role="user", message=request.message)
    db.add(user_msg_db)
    db.commit()

    async def stream_generator():
        final_reply = ""
        try:
            async for event in agent.astream_events({"messages": chat_history}, version="v2"):
                kind = event["event"]
                if kind == "on_chat_model_stream":
                    content = event["data"]["chunk"].content
                    if content:
                        final_reply += content
                        yield f"data: {json.dumps({'content': content})}\n\n"
        except Exception as e:
            logger.error(f"Agent streaming failed: {str(e)}")
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
        finally:
            if final_reply:
                # Use a new session to save the AI reply
                with SessionLocal() as local_db:
                    ai_msg_db = ChatHistory(user_id=user_id, role="ai", message=final_reply)
                    local_db.add(ai_msg_db)
                    local_db.commit()
                    
                    # Enforce limit of 5 records
                    all_records = local_db.query(ChatHistory).filter(ChatHistory.user_id == user_id).order_by(ChatHistory.timestamp.desc()).all()
                    if len(all_records) > 10:
                        for old_record in all_records[10:]:
                            local_db.delete(old_record)
                        local_db.commit()
            
            yield "data: [DONE]\n\n"

    return StreamingResponse(stream_generator(), media_type="text/event-stream")
