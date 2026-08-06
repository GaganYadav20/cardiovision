"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { aiClient } from "@/lib/api";
import { 
  Activity, HeartPulse, Stethoscope, CheckCircle, 
  AlertTriangle, ChevronRight, RefreshCw, Zap
} from "lucide-react";

const CP_MAP: Record<string, string | undefined> = {
  "0": "typical angina",
  "1": "atypical angina",
  "2": "non-anginal",
  "3": "asymptomatic",
};
const RESTECG_MAP: Record<string, string | undefined> = {
  "0": "normal",
  "1": "st-t abnormality",
  "2": "left ventricular hypertrophy",
};
const SLOPE_MAP: Record<string, string | undefined> = {
  "0": "upsloping",
  "1": "flat",
  "2": "downsloping",
};
const THAL_MAP: Record<string, string | undefined> = {
  "0": "normal",
  "1": "fixed defect",
  "2": "reversable defect",
};

const categoryColor = (category: string) =>
  category === "LOW" ? "green" :
  category === "MODERATE" ? "yellow" :
  category === "HIGH" ? "orange" : "red";

export default function PredictionPage() {
  const [loading, setLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);

  const [features, setFeatures] = useState({
    age: "",
    sex: "",
    chest_pain_type: "",
    resting_bp: "",
    cholesterol: "",
    fasting_bs: "",
    resting_ecg: "",
    max_hr: "",
    exercise_angina: "",
    oldpeak: "",
    st_slope: "",
    num_major_vessels: "",
    thal: "",
    bmi: ""
  });

  const [result, setResult] = useState<any>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFeatures({ ...features, [e.target.name]: e.target.value });
  };

  const handleAutofill = async () => {
    setOcrLoading(true);
    try {
      const response = await aiClient.post("/ocr/latest-autofill", {});
      if (response.data?.status === "success" && response.data.data) {
        const data = response.data.data;
        setFeatures({
          age: data.age?.toString() || "",
          sex: data.sex?.toString() || "1",
          chest_pain_type: data.chest_pain_type?.toString() || "0",
          resting_bp: data.resting_bp?.toString() || "",
          cholesterol: data.cholesterol?.toString() || "",
          fasting_bs: data.fasting_bs?.toString() || "0",
          resting_ecg: data.resting_ecg?.toString() || "0",
          max_hr: data.max_hr?.toString() || "",
          exercise_angina: data.exercise_angina?.toString() || "0",
          oldpeak: data.oldpeak?.toString() || "",
          st_slope: data.st_slope?.toString() || "1",
          num_major_vessels: data.num_major_vessels?.toString() || "0",
          thal: data.thal?.toString() || "1",
          bmi: data.bmi?.toString() || ""
        });
      } else {
        alert(response.data?.message || "No previous report available for autofill. Upload a report first.");
      }
    } catch (error) {
      console.error(error);
      alert("Error contacting the AI service for autofill.");
    } finally {
      setOcrLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    const num = (v: string) => (v === "" ? null : Number(v));

    // Build the fused prediction payload (UCI clinical panel + ECG panel).
    const payload = {
      uci: {
        age: num(features.age),
        sex: features.sex === "1" ? "Male" : features.sex === "0" ? "Female" : undefined,
        chest_pain_type: CP_MAP[features.chest_pain_type],
        trestbps: num(features.resting_bp),
        chol: num(features.cholesterol),
        fbs: num(features.fasting_bs),
        restecg: RESTECG_MAP[features.resting_ecg],
        thalch: num(features.max_hr),
        exang: num(features.exercise_angina),
        oldpeak: num(features.oldpeak),
        slope: SLOPE_MAP[features.st_slope],
        ca: num(features.num_major_vessels),
        thal: THAL_MAP[features.thal],
      },
      ecg: {
        age: num(features.age),
        sex: features.sex === "1" ? 1 : features.sex === "0" ? 0 : undefined,
        bmi: num(features.bmi),
      },
    };

    try {
      const response = await aiClient.post("/predict", payload);
      setResult(response.data);
    } catch (error) {
      console.error(error);
      alert("Prediction failed. Please check the inputs.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-ink font-sans selection:bg-teal-500/30">
      {/* Dynamic Background */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-teal-900/20 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-900/20 blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-linear-to-r from-teal-400 to-blue-500"
          >
            Cardiac Risk Prediction
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mt-4 text-lg text-slate-400 max-w-2xl mx-auto"
          >
            Fused multi-model risk assessment (UCI + ECG panels)
          </motion.p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Form Section */}
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-7 bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl"
          >
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
              <h2 className="text-2xl font-semibold flex items-center gap-2">
                <Activity className="text-teal-400" /> Clinical Data
              </h2>
              
              <button 
                onClick={handleAutofill}
                disabled={ocrLoading}
                type="button"
                title="Autofill OCR"
                aria-label="Autofill OCR"
                className="flex items-center gap-2 bg-linear-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-ink px-4 py-2 rounded-xl text-sm font-medium transition-all active:scale-95 shadow-lg shadow-indigo-500/25 disabled:opacity-50"
              >
                {ocrLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                Autofill OCR
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Basic Metrics */}
                <InputField label="Age" name="age" value={features.age} onChange={handleInputChange} type="number" placeholder="Years" />
                <SelectField label="Sex" name="sex" value={features.sex} onChange={handleInputChange} options={[{v:"0", l:"Female"}, {v:"1", l:"Male"}]} />
                
                {/* Core Vitals */}
                <InputField label="Resting BP" name="resting_bp" value={features.resting_bp} onChange={handleInputChange} type="number" placeholder="mmHg" />
                <InputField label="Cholesterol" name="cholesterol" value={features.cholesterol} onChange={handleInputChange} type="number" placeholder="mg/dL" />
                <InputField label="Max Heart Rate" name="max_hr" value={features.max_hr} onChange={handleInputChange} type="number" placeholder="bpm" />
                <InputField label="BMI" name="bmi" value={features.bmi} onChange={handleInputChange} type="number" step="0.1" placeholder="e.g. 24.5" />
                
                {/* ECG & Pain */}
                <SelectField label="Chest Pain Type" name="chest_pain_type" value={features.chest_pain_type} onChange={handleInputChange} 
                  options={[{v:"0", l:"Typical Angina"}, {v:"1", l:"Atypical"}, {v:"2", l:"Non-anginal"}, {v:"3", l:"Asymptomatic"}]} />
                <SelectField label="Resting ECG" name="resting_ecg" value={features.resting_ecg} onChange={handleInputChange} 
                  options={[{v:"0", l:"Normal"}, {v:"1", l:"ST-T Abnormality"}, {v:"2", l:"LV Hypertrophy"}]} />
                <SelectField label="Fasting Blood Sugar > 120" name="fasting_bs" value={features.fasting_bs} onChange={handleInputChange} 
                  options={[{v:"0", l:"No"}, {v:"1", l:"Yes"}]} />
                <SelectField label="Exercise Angina" name="exercise_angina" value={features.exercise_angina} onChange={handleInputChange} 
                  options={[{v:"0", l:"No"}, {v:"1", l:"Yes"}]} />
                
                {/* Advanced Cardiology */}
                <InputField label="ST Depression (Oldpeak)" name="oldpeak" value={features.oldpeak} onChange={handleInputChange} type="number" step="0.1" placeholder="e.g. 1.5" />
                <SelectField label="ST Slope" name="st_slope" value={features.st_slope} onChange={handleInputChange} 
                  options={[{v:"0", l:"Upsloping"}, {v:"1", l:"Flat"}, {v:"2", l:"Downsloping"}]} />
                <SelectField label="Num Major Vessels" name="num_major_vessels" value={features.num_major_vessels} onChange={handleInputChange} 
                  options={[{v:"0", l:"0"}, {v:"1", l:"1"}, {v:"2", l:"2"}, {v:"3", l:"3"}, {v:"4", l:"4"}]} />
                <SelectField label="Thalassemia" name="thal" value={features.thal} onChange={handleInputChange} 
                  options={[{v:"0", l:"Normal"}, {v:"1", l:"Fixed Defect"}, {v:"2", l:"Reversable Defect"}]} />
              </div>

              <div className="pt-6">
                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-lg py-4 rounded-2xl transition-all shadow-lg shadow-teal-500/25 active:scale-[0.98] disabled:opacity-70 flex justify-center items-center gap-2"
                >
                  {loading ? (
                    <RefreshCw className="animate-spin w-6 h-6" />
                  ) : (
                    <>Run ML Prediction <ChevronRight className="w-5 h-5" /></>
                  )}
                </button>
              </div>
            </form>
          </motion.div>

          {/* Results Section */}
          <motion.div 
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="lg:col-span-5 space-y-6"
          >
            <AnimatePresence mode="wait">
              {!result ? (
                <motion.div 
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-10 flex flex-col items-center justify-center text-center h-full min-h-[400px]"
                >
                  <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-6">
                    <HeartPulse className="w-10 h-10 text-slate-500" />
                  </div>
                  <h3 className="text-xl font-medium text-slate-300">Awaiting Data</h3>
                  <p className="text-slate-500 mt-2">Fill out the clinical parameters and run the prediction to see comprehensive risk analysis.</p>
                </motion.div>
              ) : (
                <motion.div 
                  key="result"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-6"
                >
                  {/* Score Card */}
                  <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-700 rounded-3xl p-8 relative overflow-hidden">
                    <div className={`absolute top-0 left-0 w-full h-2 ${
                      result.fused_risk_category === 'LOW' ? 'bg-green-500' :
                      result.fused_risk_category === 'MODERATE' ? 'bg-yellow-500' :
                      result.fused_risk_category === 'HIGH' ? 'bg-orange-500' : 'bg-red-500'
                    }`} />
                    
                    <h3 className="text-sm uppercase tracking-widest text-slate-400 font-semibold mb-6 flex items-center gap-2">
                      <Stethoscope className="w-4 h-4" /> Risk Assessment
                    </h3>
                    
                    <div className="flex items-end gap-4 mb-2">
                      <span className="text-6xl font-black bg-clip-text text-transparent bg-linear-to-br from-gray-900 dark:from-white to-slate-400">
                        {Math.round(result.fused_risk_score * 100)}%
                      </span>
                      <span className={`text-xl font-bold pb-2 ${
                        result.fused_risk_category === 'LOW' ? 'text-green-400' :
                        result.fused_risk_category === 'MODERATE' ? 'text-yellow-400' :
                        result.fused_risk_category === 'HIGH' ? 'text-orange-400' : 'text-red-400'
                      }`}>
                        {result.fused_risk_category}
                      </span>
                    </div>
                    
                    <p className="text-slate-400 text-sm mb-6 flex items-center gap-2">
                      {result.heart_disease_present ? (
                        <><AlertTriangle className="w-4 h-4 text-red-400" /> Heart disease indicated by the model</>
                      ) : (
                        <><CheckCircle className="w-4 h-4 text-green-400" /> No heart disease indicated</>
                      )}
                    </p>

                    <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${result.fused_risk_score * 100}%` }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className={`h-full rounded-full ${
                          result.fused_risk_category === 'LOW' ? 'bg-green-500' :
                          result.fused_risk_category === 'MODERATE' ? 'bg-yellow-500' :
                          result.fused_risk_category === 'HIGH' ? 'bg-orange-500' : 'bg-red-500'
                        }`}
                      />
                    </div>
                    <div className="mt-4 text-xs text-slate-500 flex justify-between">
                      <span>Models: {result.models_used?.join(", ") || "—"}</span>
                      <span>Latency: {result.prediction_time_ms} ms</span>
                    </div>
                  </div>

                  {/* Panel Breakdown */}
                  <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-6">
                    <h3 className="text-lg font-semibold mb-4 text-slate-200">Model Breakdown</h3>
                    <div className="space-y-4">
                      {result.uci_result && (
                        <PanelCard
                          title="UCI Clinical"
                          value={result.uci_result.presence_prob}
                          detail={result.uci_result.severity_label
                            ? `Severity: ${result.uci_result.severity_label} (${Math.round((result.uci_result.severity_score || 0) * 100)}%)`
                            : "No disease detected"}
                        />
                      )}
                      {result.cardio_result && (
                        <PanelCard title="Cardio Risk Factors" value={result.cardio_result.risk_prob} />
                      )}
                      {result.ecg_result && (
                        <PanelCard title="ECG Waveform" value={result.ecg_result.risk_prob} />
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

const PanelCard = ({ title, value, detail }: { title: string; value: number; detail?: string }) => (
  <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50">
    <div>
      <h4 className="font-medium text-slate-200">{title}</h4>
      {detail && <p className="text-sm text-slate-400 mt-1">{detail}</p>}
    </div>
    <div className="text-right shrink-0">
      <div className={`text-2xl font-bold ${
        value < 0.25 ? 'text-green-400' :
        value < 0.5 ? 'text-yellow-400' :
        value < 0.75 ? 'text-orange-400' : 'text-red-400'
      }`}>
        {Math.round(value * 100)}%
      </div>
    </div>
  </div>
);

// Reusable UI Components
const InputField = ({ label, name, value, onChange, type, step, placeholder }: any) => (
  <div className="space-y-2">
    <label htmlFor={name} className="text-sm font-medium text-slate-300">{label}</label>
    <input 
      id={name} type={type} name={name} value={value} onChange={onChange} step={step} placeholder={placeholder || label}
      className="w-full bg-slate-950/50 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all placeholder:text-slate-600"
    />
  </div>
);

const SelectField = ({ label, name, value, onChange, options }: any) => (
  <div className="space-y-2">
    <label htmlFor={name} className="text-sm font-medium text-slate-300">{label}</label>
    <select 
      id={name} name={name} value={value} onChange={onChange}
      title={label} aria-label={label}
      className="w-full bg-slate-950/50 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all appearance-none"
    >
      <option value="" disabled>Select {label}...</option>
      {options.map((opt: any) => (
        <option key={opt.v} value={opt.v}>{opt.l}</option>
      ))}
    </select>
  </div>
);
