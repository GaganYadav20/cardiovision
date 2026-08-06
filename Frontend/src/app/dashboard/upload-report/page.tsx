/**
 * app/dashboard/upload-report/page.tsx
 * -------------------------------------
 * The REPORT UPLOAD page where users can submit their medical data for AI analysis.
 *
 * This page operates in TWO PHASES:
 *
 * 1. File Upload (Phase 1)
 *    - The user drags and drops a medical report (PDF or Image).
 *    - The file is sent to the backend (`/upload/extract`), where an OCR/LLM
 *      pipeline extracts the clinical features (like Age, Cholesterol, etc.).
 *    - The backend returns a JSON object with the extracted values.
 *
 * 2. Review & Edit (Phase 2)
 *    - The UI switches to a form showing the extracted values.
 *    - The user can manually correct any OCR mistakes.
 *    - When they click "Run Prediction", the cleaned data is sent to the AI model
 *      (`/predict`). The user is then redirected to the prediction results page.
 */
"use client";
import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileText, Image as ImageIcon, X, Loader2, CheckCircle2, AlertCircle, Edit3, Activity, Cpu, Network } from "lucide-react";
import api from "@/services/api";

const FEATURE_LABELS: Record<string, string> = {
  age: "Age",
  sex: "Sex",
  chest_pain_type: "Chest Pain Type",
  resting_bp: "Resting BP",
  cholesterol: "Cholesterol",
  fasting_bs: "Fasting BS",
  resting_ecg: "Resting ECG",
  max_hr: "Max Heart Rate",
  exercise_angina: "Exercise Angina",
  oldpeak: "Oldpeak",
  st_slope: "ST Slope",
  num_major_vessels: "Major Vessels",
  thal: "Thalassemia",
  height: "Height (cm)",
  weight: "Weight (kg)",
  systolic_bp: "Systolic BP",
  diastolic_bp: "Diastolic BP",
  glucose: "Glucose",
  physical_activity: "Physical Activity",
  bmi: "BMI (Auto)",
  pulse_pressure: "Pulse Pressure (Auto)",
  map: "MAP (Auto)",
  risk_factor_count: "Risk Factor Count",
};

const FEATURE_DESCRIPTIONS: Record<string, string> = {
  age: "Age in years (18-120)",
  sex: "M = Male, F = Female",
  chest_pain_type: "0 = Typical Angina, 1 = Atypical, 2 = Non-anginal, 3 = Asymptomatic",
  resting_bp: "Resting blood pressure in mmHg (60-250)",
  cholesterol: "Serum cholesterol in mg/dl (50-600)",
  fasting_bs: "1 = if > 120 mg/dl, 0 = otherwise",
  resting_ecg: "0 = Normal, 1 = ST-T wave abnormality, 2 = LV hypertrophy",
  max_hr: "Maximum heart rate achieved (40-220)",
  exercise_angina: "Exercise-induced angina (0 = No, 1 = Yes)",
  oldpeak: "ST depression induced by exercise relative to rest (-3.0 to 7.0)",
  st_slope: "0 = Upsloping, 1 = Flat, 2 = Downsloping",
  num_major_vessels: "Number of major vessels colored by fluoroscopy (0-4)",
  thal: "0 = Normal, 1 = Fixed defect, 2 = Reversible defect",
  height: "Height in centimeters (50-250)",
  weight: "Weight in kilograms (20-300)",
  systolic_bp: "Systolic blood pressure (60-250)",
  diastolic_bp: "Diastolic blood pressure (40-150)",
  glucose: "Blood glucose level (40-500)",
  physical_activity: "0 = Inactive, 1 = Active",
  bmi: "Body Mass Index (Auto-calculated: 10-60)",
  pulse_pressure: "Systolic - Diastolic (Auto-calculated: 10-150)",
  map: "Mean Arterial Pressure (Auto-calculated: 40-200)",
  risk_factor_count: "Number of clinical risk factors (0-15)",
};

const FEATURE_RANGES: Record<string, [number, number]> = {
  age: [18, 120],
  chest_pain_type: [0, 3],
  resting_bp: [60, 250],
  cholesterol: [50, 600],
  fasting_bs: [0, 1],
  resting_ecg: [0, 2],
  max_hr: [40, 220],
  exercise_angina: [0, 1],
  oldpeak: [-3.0, 7.0],
  st_slope: [0, 2],
  num_major_vessels: [0, 4],
  thal: [0, 3],
  height: [50, 250],
  weight: [20, 300],
  systolic_bp: [60, 250],
  diastolic_bp: [40, 150],
  glucose: [40, 500],
  physical_activity: [0, 1],
  risk_factor_count: [0, 15]
};

const XGBOOST_FEATURES = [
  "age", "height", "weight", "systolic_bp", "diastolic_bp", 
  "cholesterol", "glucose", "physical_activity", "bmi", "pulse_pressure", 
  "map", "risk_factor_count"
];

const RF_FEATURES = [
  "age", "sex", "chest_pain_type", "resting_bp", "cholesterol", 
  "fasting_bs", "resting_ecg", "max_hr", "exercise_angina", 
  "oldpeak", "st_slope", "num_major_vessels", "thal"
];

const DEFAULT_FEATURES: Record<string, any> = {
  age: null, sex: null, chest_pain_type: null, resting_bp: null, cholesterol: null,
  fasting_bs: null, resting_ecg: null, max_hr: null, exercise_angina: null,
  oldpeak: null, st_slope: null, num_major_vessels: null, thal: null,
  height: null, weight: null, systolic_bp: null, diastolic_bp: null,
  glucose: null, physical_activity: null, bmi: null, pulse_pressure: null, map: null, risk_factor_count: 0
};

type Step = "upload" | "model" | "features" | "processing" | "done";

export default function UploadReport() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("model");
  const [file, setFile] = useState<File | null>(null);
  const [features, setFeatures] = useState<Record<string, any>>(DEFAULT_FEATURES);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [predictionResult, setPredictionResult] = useState<any>(null);
  const [selectedModel, setSelectedModel] = useState<"xgboost" | "random_forest_model" | null>(null);
  const [loadingOcr, setLoadingOcr] = useState(false);
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [ocrWarnings, setOcrWarnings] = useState<string[]>([]);
  const [popup, setPopup] = useState<string | null>(null);

  // Auto-compute composite fields when base fields change
  useEffect(() => {
    if (selectedModel === "xgboost") {
      const h = features.height;
      const w = features.weight;
      const s = features.systolic_bp;
      const d = features.diastolic_bp;
      
      let bmi = features.bmi;
      if (h && w && h > 0) {
        bmi = parseFloat((w / Math.pow(h / 100, 2)).toFixed(1));
      }
      
      let pp = features.pulse_pressure;
      let map = features.map;
      if (s && d) {
        pp = s - d;
        map = parseFloat((d + (1/3) * pp).toFixed(1));
      }
      
      if (bmi !== features.bmi || pp !== features.pulse_pressure || map !== features.map) {
        setFeatures(prev => ({ ...prev, bmi, pulse_pressure: pp, map }));
      }
    }
  }, [features.height, features.weight, features.systolic_bp, features.diastolic_bp, selectedModel]);

  const onDrop = useCallback(async (accepted: File[]) => {
    if (accepted.length > 0) {
      const uploadedFile = accepted[0];
      setFile(uploadedFile);
      setLoadingOcr(true);
      setOcrWarnings([]);
      try {
        const formData = new FormData();
        formData.append("file", uploadedFile);
        const res = await api.post("/ocr/extract", formData, {
          headers: { "Content-Type": "multipart/form-data" }
        });
        
        if (res.data && res.data.extracted_features) {
          setFeatures(prev => ({ ...prev, ...res.data.extracted_features }));
          setOcrConfidence(res.data.confidence || 0);
          if (res.data.warnings?.length > 0) setOcrWarnings(res.data.warnings);
        }
      } catch (err: any) {
        console.error("OCR extraction failed:", err);
        setOcrWarnings(["Could not automatically extract features. Please verify or enter values manually."]);
      } finally {
        setLoadingOcr(false);
        setStep("features");
      }
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"], "image/*": [".png", ".jpg", ".jpeg", ".tiff"] },
    maxSize: 50 * 1024 * 1024,
    multiple: false,
  });

  const handleModelSelect = (model: string) => {
    if (model === "neural_network") {
      setPopup("Planned Update in Near Future");
      return;
    }
    setSelectedModel(model as "xgboost" | "random_forest_model");
    setStep("upload");
  };

  const handleSendDetailsAndPredict = async () => {
    setError("");
    setLoading(true);

    const requiredKeys = selectedModel === "xgboost" ? XGBOOST_FEATURES : RF_FEATURES;

    // Validate ranges
    for (const key of requiredKeys) {
      if (key === "sex") continue; // Handled separately
      if (FEATURE_RANGES[key]) {
        const val = features[key];
        const [min, max] = FEATURE_RANGES[key];
        if (val < min || val > max) {
          setError(`Value for ${FEATURE_LABELS[key]} must be between ${min} and ${max}. Please add it properly within range and allowed values.`);
          setLoading(false);
          return;
        }
      }
    }
    
    // Create mutually exclusive payload
    const payload: Record<string, any> = {};
    
    // Set required keys, ensure others are null
    for (const key of Object.keys(DEFAULT_FEATURES)) {
      payload[key] = requiredKeys.includes(key) ? features[key] : null;
    }
    
    try {
      // 1. Save validated OCR data to DB
      await api.post("/ocr/save", payload);
      
      // 2. Run prediction via Spring Boot backend which internally calls AI Service
      setStep("processing");
      const predictRes = await api.post("/predictions/predict", {
        model_name: selectedModel,
        features: payload
      });
      
      setPredictionResult(predictRes.data.data);
      setStep("done");
    } catch (err: any) {
      setError(err.response?.data?.error || err.response?.data?.message || "Failed to update details and run prediction.");
      setStep("features");
    } finally {
      setLoading(false);
    }
  };

  const updateFeature = (key: string, value: string) => {
    if (key === "sex") {
      setFeatures(prev => ({ ...prev, [key]: value }));
    } else {
      setFeatures(prev => ({ ...prev, [key]: value === "" ? null : parseFloat(value) }));
    }
  };

  const isFormValid = () => {
    if (!selectedModel) return false;
    const requiredKeys = selectedModel === "xgboost" ? XGBOOST_FEATURES : RF_FEATURES;
    return requiredKeys.every(key => {
      if (key === "sex") return features[key] !== null && features[key] !== undefined && features[key] !== "";
      return features[key] !== null && features[key] !== undefined && !isNaN(features[key] as number);
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div>
        <h1 className="text-2xl font-bold text-ink">Analyze Report & Predict</h1>
        <p className="text-ink-mute text-sm mt-1">Upload a medical report, select an AI model, and get your cardiac risk assessment.</p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
        {(["Model", "Upload", "Features", "Result"] as const).map((s, i) => {
          const stepNames = ["model", "upload", "features", "done"];
          const isActive = stepNames.indexOf(step) >= i;
          return (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                isActive ? "bg-primary text-on-primary" : "bg-surface text-ink-mute"
              }`}>{i + 1}</div>
              <span className={`text-sm ${isActive ? "text-ink" : "text-ink-mute"} hidden sm:block`}>{s}</span>
              {i < 3 && <div className="w-8 h-px bg-gray-700 hidden sm:block" />}
            </div>
          );
        })}
      </div>

      {/* Step 1: Upload */}
      {step === "upload" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative">
          <div
            {...getRootProps()}
            className={`glass-card p-12 text-center cursor-pointer border-2 border-dashed transition-all ${
              isDragActive ? "border-primary-500 bg-primary-500/5" : "border-hairline-strong hover:border-primary-500/30"
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="w-16 h-16 text-primary-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-ink mb-2">
              {isDragActive ? "Drop your file here" : "Drag & drop your medical report"}
            </h3>
            <p className="text-ink-mute text-sm mb-4">Supports PDF, PNG, JPEG, TIFF (max 50MB)</p>
            <button type="button" className="px-6 py-2.5 rounded-xl button-primary text-sm font-medium">
              Browse Files
            </button>
          </div>
          <div className="text-center mt-6">
            <button onClick={() => setStep("features")} className="text-sm text-primary-400 hover:text-primary-300">
              Skip upload → Enter features manually
            </button>
          </div>
          <div className="flex justify-between mt-4">
             <button onClick={() => setStep("model")} className="text-ink-mute hover:text-ink px-4 py-2">← Back</button>
          </div>
          {loadingOcr && (
            <div className="absolute inset-0 z-10 glass-card bg-black/60 flex flex-col items-center justify-center p-6 backdrop-blur-sm">
              <Loader2 className="w-12 h-12 text-primary-400 animate-spin mb-4" />
              <h3 className="text-xl font-bold text-ink mb-2">Analyzing Report...</h3>
              <p className="text-primary-200">Extracting clinical features using Medical AI OCR</p>
            </div>
          )}
        </motion.div>
      )}

      {/* Step 2: Model Selection */}
      {step === "model" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="grid md:grid-cols-3 gap-6">
            <div onClick={() => handleModelSelect("random_forest_model")} className="glass-card p-6 cursor-pointer hover:border-teal-500/50 hover:bg-surface-2 transition-all group">
              <Activity className="w-10 h-10 text-teal-400 mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-ink mb-2">Random Forest</h3>
              <p className="text-sm text-ink-mute">Uses 13 standard clinical features (ECG, CP type, etc.) for robust baseline prediction.</p>
            </div>
            <div onClick={() => handleModelSelect("xgboost")} className="glass-card p-6 cursor-pointer hover:border-indigo-500/50 hover:bg-surface-2 transition-all group">
              <Cpu className="w-10 h-10 text-indigo-400 mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-ink mb-2">XGBoost</h3>
              <p className="text-sm text-ink-mute">Advanced model using physical vitals (BMI, Pulse Pressure, MAP) for higher precision.</p>
            </div>
            <div onClick={() => handleModelSelect("neural_network")} className="glass-card p-6 cursor-pointer opacity-70 hover:opacity-100 hover:border-purple-500/50 transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-purple-500 text-ink text-[10px] font-bold px-2 py-1 rounded-bl-lg">SOON</div>
              <Network className="w-10 h-10 text-purple-400 mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-ink mb-2">Neural Network</h3>
              <p className="text-sm text-ink-mute">Deep learning model for complex pattern recognition.</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Step 3: Features */}
      {step === "features" && selectedModel && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
          <div className="flex justify-between items-center bg-surface-2 p-4 rounded-xl border border-hairline">
            <div>
              <p className="text-sm text-ink-mute">Selected Model</p>
              <p className="font-bold text-ink text-lg">
                {selectedModel === "xgboost" ? "XGBoost" : "Random Forest"}
              </p>
            </div>
            <button onClick={() => setStep("model")} className="text-sm text-primary-400 hover:text-primary-300">Change Model</button>
          </div>

          <div className="glass-card p-5 border border-primary-500/20">
            <div className="flex items-center gap-2 mb-6">
              <Edit3 className="w-5 h-5 text-primary-400" />
              <h3 className="text-lg font-semibold text-ink">Required Clinical Features</h3>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6">
              {(selectedModel === "xgboost" ? XGBOOST_FEATURES : RF_FEATURES).map((key) => {
                const isAuto = ["bmi", "pulse_pressure", "map"].includes(key);
                return (
                  <div key={key} className={`space-y-1.5 ${isAuto ? "opacity-80" : ""}`}>
                    <label htmlFor={key} className="block text-sm font-medium text-ink">{FEATURE_LABELS[key]}</label>
                    <p className="text-xs text-ink-mute mb-2">{FEATURE_DESCRIPTIONS[key]}</p>
                    {key === "sex" ? (
                      <select
                        id={key}
                        name={key}
                        value={features[key] || ""}
                        onChange={(e) => updateFeature(key, e.target.value)}
                        disabled={loading}
                        className="w-full px-4 py-2.5 rounded-lg bg-surface-2 border border-hairline text-ink text-sm focus:border-primary-500 outline-none transition-all"
                      >
                        <option value="" disabled>Select Sex</option>
                        <option value="M">Male (M)</option>
                        <option value="F">Female (F)</option>
                      </select>
                    ) : (
                      <input
                        id={key}
                        name={key}
                        type="number"
                        step="any"
                        placeholder={FEATURE_DESCRIPTIONS[key]}
                        value={features[key] ?? ""}
                        onChange={(e) => updateFeature(key, e.target.value)}
                        onWheel={(e) => (e.target as HTMLElement).blur()}
                        disabled={isAuto || loading}
                        className={`w-full px-4 py-2.5 rounded-lg bg-surface-2 border border-hairline text-ink text-sm focus:border-primary-500 outline-none transition-all ${isAuto ? "cursor-not-allowed bg-surface-3 text-primary-300 font-bold" : ""}`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-4 py-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium">
              <AlertCircle className="w-5 h-5 shrink-0" /> {error}
            </div>
          )}

          <button
            onClick={handleSendDetailsAndPredict}
            disabled={loading || !isFormValid()}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-xl button-primary font-bold text-lg hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/25"
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : "Send Details"}
          </button>
          {!isFormValid() && (
            <p className="text-amber-400 text-xs text-center mt-2 font-medium">
              ⚠️ Please fill all required clinical features for the {selectedModel === "xgboost" ? "XGBoost" : "Random Forest"} model in the valid ranges.
            </p>
          )}
        </motion.div>
      )}

      {/* Step 4: Processing */}
      {step === "processing" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-12 text-center border border-primary-500/30">
          <Loader2 className="w-16 h-16 text-primary-400 mx-auto mb-6 animate-spin" />
          <h3 className="text-2xl font-bold text-ink mb-2">Analyzing Cardiac Risk...</h3>
          <p className="text-primary-200">Running data through {selectedModel === "xgboost" ? "XGBoost" : "Random Forest"} AI model.</p>
        </motion.div>
      )}

      {/* Step 5: Done */}
      {step === "done" && predictionResult && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
          <div className="glass-card p-10 text-center relative overflow-hidden border border-hairline-strong">
            <div className={`absolute top-0 left-0 w-full h-2 ${
              predictionResult.riskCategory === 'LOW' ? 'bg-green-500' :
              predictionResult.riskCategory === 'MODERATE' ? 'bg-yellow-500' :
              predictionResult.riskCategory === 'HIGH' ? 'bg-orange-500' : 'bg-red-500'
            }`} />
            
            <div className="w-20 h-20 mx-auto bg-surface-2 rounded-full flex items-center justify-center mb-6 shadow-inner">
              <CheckCircle2 className="w-10 h-10 text-green-400" />
            </div>
            
            <h3 className="text-sm uppercase tracking-widest text-ink-mute font-semibold mb-6">Prediction Complete</h3>
            
            <div className="flex items-end justify-center gap-4 mb-2">
              <span className="text-7xl font-black bg-clip-text text-transparent bg-linear-to-br from-gray-900 dark:from-white to-gray-400">
                {Math.round(predictionResult.riskScore * 100)}%
              </span>
            </div>
            <p className={`text-2xl font-bold mb-6 ${
              predictionResult.riskCategory === 'LOW' ? 'text-green-400' :
              predictionResult.riskCategory === 'MODERATE' ? 'text-yellow-400' :
              predictionResult.riskCategory === 'HIGH' ? 'text-orange-400' : 'text-red-400'
            }`}>
              {predictionResult.riskCategory} RISK
            </p>
            
            <div className="w-full max-w-md mx-auto bg-surface-3 rounded-full h-4 overflow-hidden mb-8">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${predictionResult.riskScore * 100}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className={`h-full rounded-full ${
                  predictionResult.riskCategory === 'LOW' ? 'bg-green-500' :
                  predictionResult.riskCategory === 'MODERATE' ? 'bg-yellow-500' :
                  predictionResult.riskCategory === 'HIGH' ? 'bg-orange-500' : 'bg-red-500'
                }`}
              />
            </div>
            
            <button
              onClick={() => router.push(`/dashboard`)}
              className="px-8 py-4 rounded-xl button-primary font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/25"
            >
              Return to Dashboard
            </button>
          </div>
        </motion.div>
      )}

      {/* Popup Modal */}
      <AnimatePresence>
        {popup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center px-4"
            onClick={() => setPopup(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-card p-6 max-w-md w-full text-center relative border border-primary-500/30 bg-surface-1"
              onClick={e => e.stopPropagation()}
            >
              <button onClick={() => setPopup(null)} className="absolute top-4 right-4 text-ink-mute hover:text-ink">
                <X className="w-5 h-5" />
              </button>
              <div className="flex justify-center mb-4">
                 <img src="/Logo.jpeg" alt="CardioVision Logo" className="w-12 h-12 rounded-full shadow-lg" />
              </div>
              <h3 className="text-xl font-bold text-ink mb-2">CardioVision</h3>
              <p className="text-ink-mute">{popup}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
