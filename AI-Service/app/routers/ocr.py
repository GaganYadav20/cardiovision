"""
CardioVision AI - OCR Router
Extracts clinical features from medical report images/PDFs.
"""

import re
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.db_models import OCRData
from app.schemas.prediction import OCROutput
from app.config import settings
from pydantic import BaseModel

router = APIRouter()

# Hard cap on upload size to prevent memory exhaustion (10 MB).
MAX_UPLOAD_BYTES = 10 * 1024 * 1024

# Patterns for extracting clinical values
PATTERNS = {
    "blood_pressure": [
        r"(?:BP|Blood\s*Pressure|Systolic)[:\s]*(\d{2,3})\s*/\s*(\d{2,3})",
        r"(\d{2,3})\s*/\s*(\d{2,3})\s*(?:mmHg|mm\s*Hg)",
    ],
    "heart_rate": [
        r"(?:HR|Heart\s*Rate|Pulse)[:\s]*(\d{2,3})",
        r"(\d{2,3})\s*(?:bpm|BPM)",
    ],
    "cholesterol": [
        r"(?:Total\s*)?(?:Cholesterol|CHOL)[:\s]*(\d{2,3})",
    ],
    "ldl": [
        r"(?:LDL)[:\s-]*(\d{2,3})",
    ],
    "hdl": [
        r"(?:HDL)[:\s-]*(\d{2,3})",
    ],
    "triglycerides": [
        r"(?:Triglycerides?|TG|TRIG)[:\s]*(\d{2,4})",
    ],
    "bmi": [
        r"(?:BMI|Body\s*Mass\s*Index)[:\s]*(\d{1,2}\.?\d{0,2})",
    ],
    "age": [
        r"(?:Age)[:\s]*(\d{1,3})",
    ],
    "glucose": [
        r"(?:Glucose|FBS|Fasting\s*Blood\s*Sugar)[:\s]*(\d{2,3})",
    ],
}


@router.post("/ocr/extract", response_model=OCROutput)
async def extract_from_report(file: UploadFile = File(...)):
    """
    Extract clinical features from uploaded medical report.
    Supports PDF, PNG, JPEG, TIFF formats.
    """
    if not file.content_type:
        raise HTTPException(status_code=400, detail="Unknown file type")
    
    allowed_types = [
        "application/pdf", "image/png", "image/jpeg", "image/tiff"
    ]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {file.content_type}. Supported: PDF, PNG, JPEG, TIFF"
        )
    
    try:
        contents = await file.read(MAX_UPLOAD_BYTES + 1)
        if len(contents) > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"File is too large. Maximum allowed size is {MAX_UPLOAD_BYTES // (1024 * 1024)} MB."
            )
        raw_text = ""
        
        # Attempt OCR extraction
        try:
            if file.content_type == "application/pdf":
                raw_text = _extract_text_from_pdf(contents)
            else:
                raw_text = _extract_text_from_image(contents)
                
            # Basic Anonymization: remove names from raw text before storing
            raw_text = re.sub(
                r"(?i)(name|patient)\s*[:\-]?\s*[A-Za-z]+\s+[A-Za-z]+",
                r"\1: [ANONYMIZED]",
                raw_text,
            )
        except Exception as e:
            raw_text = f"OCR extraction failed: {str(e)}. Using sample data."
        
        # Parse extracted text for clinical values using Local LLM
        from langchain_ollama import ChatOllama
        from langchain_core.prompts import ChatPromptTemplate
        import json

        extracted = {}
        warnings = []
        confidence = 0.0

        if raw_text and len(raw_text) > 10:
            try:
                llm = ChatOllama(model="llama3.2", temperature=0, format="json")
                prompt = ChatPromptTemplate.from_messages([
                    ("system", "Extract these clinical features from the medical text. Output ONLY valid JSON, nothing else. If a feature is not mentioned, use null.\nFeatures expected:\n1. age (integer)\n2. sex (0=female, 1=male)\n3. chest_pain_type (0=typical angina, 1=atypical, 2=non-anginal, 3=asymptomatic)\n4. resting_bp (integer, mmHg)\n5. cholesterol (integer, mg/dL)\n6. fasting_bs (1 if fasting blood sugar > 120 mg/dl, 0 otherwise)\n7. resting_ecg (0=normal, 1=ST-T wave abnormality, 2=left ventricular hypertrophy)\n8. max_hr (integer, max heart rate achieved)\n9. exercise_angina (1=yes, 0=no)\n10. oldpeak (float, ST depression)\n11. st_slope (0=upsloping, 1=flat, 2=downsloping)\n12. num_major_vessels (integer 0-4)\n13. thal (0=normal, 1=fixed defect, 2=reversable defect)\n14. bmi (float)\n15. height (float, in cm)\n16. weight (float, in kg)"),
                    ("user", "Report text:\n{text}")
                ])
                chain = prompt | llm
                response = chain.invoke({"text": raw_text})
                
                content = response.content.strip()
                if content.startswith("```json"):
                    content = content[7:-3].strip()
                elif content.startswith("```"):
                    content = content[3:-3].strip()
                
                parsed_data = json.loads(content)
                
                # Filter out nulls and format
                for k, v in parsed_data.items():
                    if v is not None:
                        try:
                            extracted[k] = float(v) if isinstance(v, float) else int(v)
                        except (ValueError, TypeError):
                            pass
                
                # Composite Field Calculation (BMI)
                if extracted.get("bmi") is None and extracted.get("height") and extracted.get("weight"):
                    try:
                        h_m = float(extracted["height"]) / 100.0
                        w_kg = float(extracted["weight"])
                        if h_m > 0:
                            extracted["bmi"] = round(w_kg / (h_m * h_m), 1)
                    except:
                        pass
                
                # Clean up non-ML features
                extracted.pop("height", None)
                extracted.pop("weight", None)
                            
                if extracted:
                    confidence = 0.95
                else:
                    warnings.append("LLM could not find relevant clinical features in the text.")
            except Exception as e:
                warnings.append(f"LLM Extraction failed: {str(e)}")
                # Fallback to regex
                extracted, confidence, regex_warnings = _parse_clinical_values(raw_text)
                warnings.extend(regex_warnings)
        else:
            # Fallback to regex if short text
            extracted, confidence, regex_warnings = _parse_clinical_values(raw_text)
            warnings.extend(regex_warnings)
        
        # We no longer save to the database here. 
        # The frontend will display the extracted features for the user to validate/edit,
        # and then send a separate request to save the validated data.

        return OCROutput(
            extracted_features=extracted,
            confidence=confidence,
            raw_text=raw_text[:2000],  # Limit raw text length
            warnings=warnings
        )
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OCR processing failed: {str(e)}")


# def _extract_text_from_image(image_bytes: bytes) -> str:
#     """Extract text from image dynamically using Groq Vision, EasyOCR (GPU), Tesseract, or EasyOCR (CPU)."""
#     try:
#         from app.config import settings
        
#         # 1. Groq Vision
#         if settings.GROQ_API_KEY:
#             try:
#                 import base64
#                 from langchain_groq import ChatGroq
#                 from langchain_core.messages import HumanMessage
#                 import logging
                
#                 logger = logging.getLogger(__name__)
                
#                 llm = ChatGroq(model="llama-3.2-11b-vision-preview", temperature=0)
#                 base64_image = base64.b64encode(image_bytes).decode('utf-8')
#                 message = HumanMessage(
#                     content=[
#                         {"type": "text", "text": "Extract all clinical text from this medical report. Return ONLY the raw transcribed text. Do not summarize or format."},
#                         {
#                             "type": "image_url",
#                             "image_url": {"url": f"data:image/jpeg;base64,{base64_image}"},
#                         },
#                     ]
#                 )
#                 response = llm.invoke([message])
#                 if response.content and len(response.content) > 10:
#                     return response.content
#                 else:
#                     logger.warning("Groq Vision returned empty result. Falling back.")
#             except Exception as groq_e:
#                 import logging
#                 logging.getLogger(__name__).warning(f"Groq Vision failed: {groq_e}. Falling back to local OCR.")
                
#         import torch
#         import shutil
#         import os
        
#         # Check for GPU
#         has_gpu = torch.cuda.is_available()
        
#         # Check for Tesseract in PATH or default Windows installation path
#         tesseract_path = shutil.which("tesseract") or shutil.which("tesseract.exe")
#         if not tesseract_path and os.path.exists(r"C:\Program Files\Tesseract-OCR\tesseract.exe"):
#             tesseract_path = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
            
#         has_tesseract = tesseract_path is not None

#         if has_gpu:
#             # 2. EasyOCR (GPU)
#             import easyocr
#             import numpy as np
#             from PIL import Image
#             import io
            
#             image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
#             img_array = np.array(image)
#             reader = easyocr.Reader(['en'], gpu=True)
#             result = reader.readtext(img_array, detail=0)
#             return " ".join(result)
            
#         elif has_tesseract:
#             # 3. Tesseract (CPU)
#             import pytesseract
#             from PIL import Image
#             import io
            
#             if tesseract_path:
#                 pytesseract.pytesseract.tesseract_cmd = tesseract_path
                
#             image = Image.open(io.BytesIO(image_bytes))
#             text = pytesseract.image_to_string(image)
#             return text
            
#         else:
#             # 4. EasyOCR (CPU Fallback)
#             import easyocr
#             import numpy as np
#             from PIL import Image
#             import io
            
#             image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
#             img_array = np.array(image)
#             reader = easyocr.Reader(['en'], gpu=False)
#             result = reader.readtext(img_array, detail=0)
#             return " ".join(result)
            
#     except Exception as e:
#         return f"OCR Engine error: {str(e)}"


def _extract_text_from_image(image_bytes: bytes) -> str:
    """Extract text from image dynamically using Groq Vision or Local GLM-OCR via Ollama."""
    try:
        from app.config import settings
        import base64
        import logging
        
        logger = logging.getLogger(__name__)
        base64_image = base64.b64encode(image_bytes).decode('utf-8')
        
        # 1. Groq Vision (Primary)
        if settings.GROQ_API_KEY:
            try:
                from langchain_groq import ChatGroq
                from langchain_core.messages import HumanMessage
                
                llm = ChatGroq(model="llama-3.2-11b-vision-preview", temperature=0)
                message = HumanMessage(
                    content=[
                        {"type": "text", "text": "Extract all clinical text from this medical report. Return ONLY the raw transcribed text. Do not summarize or format."},
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:image/jpeg;base64,{base64_image}"},
                        },
                    ]
                )
                response = llm.invoke([message])
                if response.content and len(response.content) > 10:
                    return response.content
                else:
                    logger.warning("Groq Vision returned empty result. Falling back to local OCR.")
            except Exception as groq_e:
                logger.warning(f"Groq Vision failed: {groq_e}. Falling back to local OCR.")
                
        # 2. Local Fallback: GLM-OCR via Ollama
        from langchain_ollama import ChatOllama
        from langchain_core.messages import HumanMessage
        
        # Leverages Ollama's direct Hugging Face model pull (Requires Ollama v0.3.0+)
        llm = ChatOllama(
            base_url="http://127.0.0.1:11434",
            model="hf.co/ggml-org/GLM-OCR-GGUF:Q8_0", 
            temperature=0
        )
        
        message = HumanMessage(
            content=[
                {"type": "text", "text": "Extract all text from this image. Return ONLY the transcribed text. Do not summarize."},
                {
                    "type": "image_url",
                    "image_url": {"url": f"data:image/jpeg;base64,{base64_image}"},
                },
            ]
        )
        
        logger.info("Executing local OCR extraction using GLM-OCR-GGUF...")
        response = llm.invoke([message])
        
        return response.content.strip()
        
    except Exception as e:
        return f"OCR Engine error: {str(e)}"

def _extract_text_from_pdf(pdf_bytes: bytes) -> str:
    """Extract text from PDF by converting to image first."""
    try:
        import fitz  # PyMuPDF
        
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        texts = []
        for i, page in enumerate(doc):
            if i >= 5:  # Limit to first 5 pages
                break
            # Render page to an image (scale by 2 for better OCR quality)
            pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))
            img_bytes = pix.tobytes("jpeg")
            text = _extract_text_from_image(img_bytes)
            texts.append(text)
        
        return "\n".join(texts)
    except Exception as e:
        return f"PDF conversion error: {str(e)}"


class AutofillRequest(BaseModel):
    pass

@router.post("/ocr/latest-autofill")
async def latest_ocr_autofill(request: AutofillRequest, db: Session = Depends(get_db)):
    """
    Fetch the latest OCR text and parse it into ML features.
    OCR data is no longer persisted by this service (the frontend saves the
    user-validated data via the backend), so this returns a clean message
    instead of the previous column error.
    """
    return {
        "status": "error",
        "message": "No recent medical reports found. Please upload a report first.",
    }


def _parse_clinical_values(text: str) -> tuple[dict, float, list[str]]:
    """Parse OCR text to extract clinical feature values."""
    extracted = {}
    warnings = []
    found_count = 0
    total_patterns = len(PATTERNS)
    
    for feature, patterns in PATTERNS.items():
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                try:
                    if feature == "blood_pressure":
                        extracted["resting_bp"] = int(match.group(1))
                        found_count += 1
                    else:
                        value = match.group(1)
                        extracted[feature] = float(value) if "." in value else int(value)
                        found_count += 1
                except (ValueError, IndexError):
                    warnings.append(f"Could not parse {feature}")
                break
    
    if found_count == 0:
        warnings.append("No clinical values could be extracted from the document. Please enter values manually.")
        # Never fabricate clinical values - return empty so the UI prompts the user.
        extracted = {}
    
    confidence = found_count / total_patterns if total_patterns > 0 else 0.0
    
    return extracted, round(confidence, 2), warnings
