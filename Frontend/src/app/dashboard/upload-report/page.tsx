"use client";
import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, X, Loader2, CheckCircle2, AlertCircle, Edit3 } from "lucide-react";
import api from "@/services/api";

const FEATURE_LABELS: Record<string, string> = {
  age: "Age",
  sex: "Sex (M/F)",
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
  smoke: "Smoker",
  alcohol: "Alcohol Consumption",
  heart_rate: "Heart Rate",
  rr_interval: "RR Interval (ms)",
  pr_interval: "PR Interval (ms)",
  qrs_duration: "QRS Duration (ms)",
  qt_interval: "QT Interval (ms)",
  p_axis: "P Wave Axis (deg)",
  qrs_axis: "QRS Axis (deg)",
  t_axis: "T Wave Axis (deg)",
  bmi: "BMI (Auto)",
};

const FEATURE_DESCRIPTIONS: Record<string, string> = {
  age: "Age in years (18-120)",
  sex: "M = Male, F = Female",
  chest_pain_type: "0 = Typical Angina, 1 = Atypical, 2 = Non-anginal, 3 = Asymptomatic",
  resting_bp: "Resting blood pressure in mmHg (60-250)",
  cholesterol: "Serum cholesterol in mg/dl (50-600) (Cardio: 1=normal, 2=above, 3=well above)",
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
  glucose: "Blood glucose level (40-500) (Cardio: 1=normal, 2=above, 3=well above)",
  physical_activity: "0 = Inactive, 1 = Active",
  smoke: "0 = Non-smoker, 1 = Smoker",
  alcohol: "0 = No, 1 = Yes",
  heart_rate: "Resting Heart Rate (bpm)",
  rr_interval: "RR interval (ms)",
  pr_interval: "PR interval (ms)",
  qrs_duration: "QRS duration (ms)",
  qt_interval: "QT interval (ms)",
  p_axis: "P axis (degrees)",
  qrs_axis: "QRS axis (degrees)",
  t_axis: "T axis (degrees)",
  bmi: "Body Mass Index (Auto-calculated)",
};

const FUSED_FEATURES = [
  "age", "sex", "height", "weight", "bmi",
  "systolic_bp", "diastolic_bp", "resting_bp",
  "cholesterol", "glucose", "fasting_bs",
  "smoke", "alcohol", "physical_activity",
  "chest_pain_type", "resting_ecg", "max_hr", "exercise_angina", 
  "oldpeak", "st_slope", "num_major_vessels", "thal",
  "heart_rate", "rr_interval", "pr_interval", "qrs_duration", 
  "qt_interval", "p_axis", "qrs_axis", "t_axis"
];

const DEFAULT_FEATURES: Record<string, any> = {
  age: null, sex: null, height: null, weight: null, bmi: null,
  systolic_bp: null, diastolic_bp: null, resting_bp: null,
  cholesterol: null, glucose: null, fasting_bs: null,
  smoke: null, alcohol: null, physical_activity: null,
  chest_pain_type: null, resting_ecg: null, max_hr: null, exercise_angina: null, 
  oldpeak: null, st_slope: null, num_major_vessels: null, thal: null,
  heart_rate: null, rr_interval: null, pr_interval: null, qrs_duration: null, 
  qt_interval: null, p_axis: null, qrs_axis: null, t_axis: null
};

const DUMMY_DATA: Record<string, any> = {
  age: 55, sex: "M", height: 175, weight: 80, bmi: 26.1,
  systolic_bp: 130, diastolic_bp: 85, resting_bp: 130,
  cholesterol: 220, glucose: 1, fasting_bs: 0,
  smoke: 0, alcohol: 0, physical_activity: 1,
  chest_pain_type: 1, resting_ecg: 0, max_hr: 145, exercise_angina: 0, 
  oldpeak: 1.2, st_slope: 1, num_major_vessels: 0, thal: 2,
  heart_rate: 72, rr_interval: 833, pr_interval: 160, qrs_duration: 90, 
  qt_interval: 400, p_axis: 60, qrs_axis: 45, t_axis: 40
};

type Step = "upload" | "features" | "processing" | "done";

export default function UploadReport() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [features, setFeatures] = useState<Record<string, any>>(DEFAULT_FEATURES);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [predictionResult, setPredictionResult] = useState<any>(null);
  const [loadingOcr, setLoadingOcr] = useState(false);
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [ocrWarnings, setOcrWarnings] = useState<string[]>([]);
  const [popup, setPopup] = useState<string | null>(null);

  // Auto-compute composite fields when base fields change
  useEffect(() => {
    const h = features.height;
    const w = features.weight;
    
    let bmi = features.bmi;
    if (h && w && h > 0) {
      bmi = parseFloat((w / Math.pow(h / 100, 2)).toFixed(1));
    }
    
    if (bmi !== features.bmi) {
      setFeatures(prev => ({ ...prev, bmi }));
    }
  }, [features.height, features.weight]);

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

  const handleSendDetailsAndPredict = async () => {
    setError("");
    setLoading(true);

    // Map features to PatientPayload format for fused model
    const sexValue = features.sex === "M" ? "Male" : features.sex === "F" ? "Female" : null;
    const genderNum = features.sex === "M" ? 1 : features.sex === "F" ? 2 : null;
    const ecgSexNum = features.sex === "M" ? 1 : features.sex === "F" ? 0 : null;
    
    const payload = {
      uci: {
        age: features.age,
        sex: sexValue,
        chest_pain_type: features.chest_pain_type?.toString(),
        trestbps: features.resting_bp,
        chol: features.cholesterol,
        fbs: features.fasting_bs,
        restecg: features.resting_ecg?.toString(),
        thalch: features.max_hr,
        exang: features.exercise_angina,
        oldpeak: features.oldpeak,
        slope: features.st_slope?.toString(),
        ca: features.num_major_vessels,
        thal: features.thal?.toString()
      },
      cardio: {
        age: features.age,
        gender: genderNum,
        height: features.height,
        weight: features.weight,
        systolic_bp: features.systolic_bp,
        diastolic_bp: features.diastolic_bp,
        cholesterol: features.cholesterol,
        glucose: features.glucose,
        smoke: features.smoke,
        alcohol: features.alcohol,
        physical_activity: features.physical_activity
      },
      ecg: {
        heart_rate: features.heart_rate,
        rr_interval: features.rr_interval,
        pr_interval: features.pr_interval,
        qrs_duration: features.qrs_duration,
        qt_interval: features.qt_interval,
        p_axis: features.p_axis,
        qrs_axis: features.qrs_axis,
        t_axis: features.t_axis,
        age: features.age,
        sex: ecgSexNum,
        height: features.height,
        weight: features.weight,
        bmi: features.bmi
      }
    };
    
    try {
      setStep("processing");
      const predictRes = await api.post("/predictions/predict", payload);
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

  const fillDummyData = () => {
    // Generate random values within sensible ranges
    const randomData: Record<string, any> = {
      age: Math.floor(Math.random() * (80 - 20) + 20),
      sex: Math.random() > 0.5 ? "M" : "F",
      height: Math.floor(Math.random() * (190 - 150) + 150),
      weight: Math.floor(Math.random() * (120 - 50) + 50),
      bmi: 0, // will be auto-calculated
      systolic_bp: Math.floor(Math.random() * (180 - 90) + 90),
      diastolic_bp: Math.floor(Math.random() * (120 - 60) + 60),
      resting_bp: Math.floor(Math.random() * (200 - 90) + 90),
      cholesterol: Math.floor(Math.random() * (400 - 100) + 100),
      glucose: Math.floor(Math.random() * 3) + 1,
      fasting_bs: Math.random() > 0.5 ? 1 : 0,
      smoke: Math.random() > 0.5 ? 1 : 0,
      alcohol: Math.random() > 0.5 ? 1 : 0,
      physical_activity: Math.random() > 0.5 ? 1 : 0,
      chest_pain_type: Math.floor(Math.random() * 4),
      resting_ecg: Math.floor(Math.random() * 3),
      max_hr: Math.floor(Math.random() * (200 - 60) + 60),
      exercise_angina: Math.random() > 0.5 ? 1 : 0,
      oldpeak: parseFloat((Math.random() * 6.0).toFixed(1)),
      st_slope: Math.floor(Math.random() * 3),
      num_major_vessels: Math.floor(Math.random() * 4),
      thal: Math.floor(Math.random() * 3),
      heart_rate: Math.floor(Math.random() * (180 - 40) + 40),
      rr_interval: Math.floor(Math.random() * (1200 - 300) + 300),
      pr_interval: Math.floor(Math.random() * (250 - 100) + 100),
      qrs_duration: Math.floor(Math.random() * (120 - 60) + 60),
      qt_interval: Math.floor(Math.random() * (450 - 300) + 300),
      p_axis: Math.floor(Math.random() * 180 - 90),
      qrs_axis: Math.floor(Math.random() * 180 - 90),
      t_axis: Math.floor(Math.random() * 180 - 90),
    };
    
    setFeatures(randomData);
    setStep("features");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div>
        <h1 className="text-2xl font-bold text-ink">Analyze Report & Predict</h1>
        <p className="text-ink-mute text-sm mt-1">Upload a medical report and get your fused cardiac risk assessment.</p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
        {(["Upload", "Features", "Result"] as const).map((s, i) => {
          const stepNames = ["upload", "features", "done"];
          const isActive = stepNames.indexOf(step) >= i || step === "processing";
          return (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                isActive ? "bg-primary text-on-primary" : "bg-surface text-ink-mute"
              }`}>{i + 1}</div>
              <span className={`text-sm ${isActive ? "text-ink" : "text-ink-mute"} hidden sm:block`}>{s}</span>
              {i < 2 && <div className="w-8 h-px bg-gray-700 hidden sm:block" />}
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
          <div className="text-center mt-6 flex flex-col sm:flex-row justify-center gap-4">
            <button onClick={() => setStep("features")} className="text-sm text-primary-400 hover:text-primary-300">
              Skip upload → Enter features manually
            </button>
            <button onClick={fillDummyData} className="text-sm text-amber-400 hover:text-amber-300">
              Fill Dummy Data for Testing
            </button>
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

      {/* Step 2: Features */}
      {step === "features" && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
          <div className="glass-card p-5 border border-primary-500/20">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-primary-400" />
                <h3 className="text-lg font-semibold text-ink">Clinical Features</h3>
              </div>
              <button onClick={fillDummyData} className="text-sm px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors border border-amber-500/20">
                Fill Dummy Data
              </button>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {FUSED_FEATURES.map((key) => {
                const isAuto = ["bmi"].includes(key);
                return (
                  <div key={key} className={`space-y-1.5 ${isAuto ? "opacity-80" : ""}`}>
                    <label htmlFor={key} className="block text-sm font-medium text-ink">{FEATURE_LABELS[key]}</label>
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
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-xl button-primary font-bold text-lg hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/25"
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : "Run Prediction"}
          </button>
        </motion.div>
      )}

      {/* Step 3: Processing */}
      {step === "processing" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-12 text-center border border-primary-500/30">
          <Loader2 className="w-16 h-16 text-primary-400 mx-auto mb-6 animate-spin" />
          <h3 className="text-2xl font-bold text-ink mb-2">Analyzing Cardiac Risk...</h3>
          <p className="text-primary-200">Running data through Fused Prediction Models.</p>
        </motion.div>
      )}

      {/* Step 4: Done */}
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
