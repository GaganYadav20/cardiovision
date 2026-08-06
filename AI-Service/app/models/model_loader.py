"""
CardioVision AI - Model Loader
Loads the all_models_bundle.joblib containing 4 XGBoost models.
"""

import joblib
import warnings
from pathlib import Path
from typing import Optional

from app.config import settings


class ModelManager:
    """Manages all ML models. Bundle is loaded once at startup and kept in memory."""

    def __init__(self):
        self.bundle: dict = {}
        self.model_info: dict = {}
        self._initialized = False

    def load_all_models(self):
        """Load all_models_bundle.joblib from disk into memory."""
        model_dir = Path(settings.MODEL_DIR)
        bundle_path = model_dir / "all_models_bundle.joblib"

        if not bundle_path.exists():
            print(f"  [ERROR] Bundle not found at {bundle_path}")
            self._initialized = True
            return

        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore", UserWarning)
                self.bundle = joblib.load(bundle_path)

            expected_keys = [
                "uci_presence_model", "uci_severity_model", "uci_feature_cols",
                "cardio_model", "cardio_feature_cols",
                "ecg_model", "ecg_feature_cols",
            ]
            missing = [k for k in expected_keys if k not in self.bundle]
            if missing:
                print(f"  [WARNING] Bundle missing keys: {missing}")

            self.model_info = {
                "uci_presence_model":  {"version": "1.0.0", "type": "XGBClassifier", "description": "UCI clinical presence model"},
                "uci_severity_model":  {"version": "1.0.0", "type": "XGBClassifier", "description": "UCI clinical severity model"},
                "cardio_model":        {"version": "1.0.0", "type": "XGBClassifier", "description": "Cardio risk factor model"},
                "ecg_model":           {"version": "1.0.0", "type": "XGBClassifier", "description": "ECG waveform model"},
            }

            loaded = [k for k in expected_keys if k in self.bundle and hasattr(self.bundle.get(k), "predict")]
            print(f"  [OK] Loaded bundle from {bundle_path}")
            print(f"  [STATS] Models ready: {[k for k in loaded]}")

        except Exception as e:
            print(f"  [ERROR] Failed to load bundle: {e}")

        self._initialized = True

    def get_bundle(self) -> dict:
        """Return the full model bundle dict."""
        return self.bundle

    def get_model(self, model_name: str):
        """Get a single model from the bundle by key."""
        if model_name not in self.bundle:
            available = [k for k in self.bundle if hasattr(self.bundle[k], "predict")]
            raise ValueError(f"Model '{model_name}' not found. Available: {available}")
        return self.bundle[model_name]

    def get_model_info(self, model_name: str) -> Optional[dict]:
        """Get model metadata."""
        return self.model_info.get(model_name)

    def list_models(self) -> list[dict]:
        """List all models in the bundle."""
        return [
            {
                "name": name,
                "version": info["version"],
                "type": info["type"],
                "description": info["description"],
                "loaded": name in self.bundle,
            }
            for name, info in self.model_info.items()
        ]

    def unload_all_models(self):
        """Release all models from memory."""
        self.bundle.clear()
        self.model_info.clear()
        self._initialized = False
