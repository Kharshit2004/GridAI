"""
Machine Learning Forecasting & Peak Detection Inference Service.
"""
import os
import math
import numpy as np
import pandas as pd
from datetime import datetime, timedelta, timezone
from typing import List, Dict, Any, Optional
import joblib

MODEL_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "trained_models"))
REG_MODEL_PATH = os.path.join(MODEL_DIR, "energy_demand_forecaster.joblib")
CLF_MODEL_PATH = os.path.join(MODEL_DIR, "peak_demand_detector.joblib")
META_PATH = os.path.join(MODEL_DIR, "model_metadata.joblib")


class EnergyMLService:
    def __init__(self):
        self.reg_model = None
        self.clf_model = None
        self.metadata = None
        self._load_models()

    def _load_models(self):
        try:
            if os.path.exists(REG_MODEL_PATH) and os.path.exists(CLF_MODEL_PATH):
                self.reg_model = joblib.load(REG_MODEL_PATH)
                self.clf_model = joblib.load(CLF_MODEL_PATH)
                if os.path.exists(META_PATH):
                    self.metadata = joblib.load(META_PATH)
        except Exception as e:
            print(f"Warning: Failed to load ML models: {e}")

    def is_ready(self) -> bool:
        return self.reg_model is not None and self.clf_model is not None

    def get_model_info(self) -> Dict[str, Any]:
        if not self.is_ready():
            return {"status": "not_loaded", "models": []}
        return {
            "status": "ready",
            "metadata": self.metadata,
            "forecaster": "RandomForestRegressor(n_estimators=100)",
            "detector": "GradientBoostingClassifier(n_estimators=80)"
        }

    def predict_next_hours(
        self,
        recent_powers: List[float],
        start_time: Optional[datetime] = None,
        hours_ahead: int = 24,
        outdoor_temp_base: float = 24.0
    ) -> List[Dict[str, Any]]:
        """
        Generate recursive multi-step forecasts for the upcoming N hours.
        Returns a list of dicts with:
        - timestamp
        - predicted_power_kw
        - predicted_energy_kwh
        - is_peak
        - peak_probability
        - solar_estimate_kw
        """
        if start_time is None:
            start_time = datetime.now(timezone.utc)
            
        # Fallback if no recent history provided
        if not recent_powers:
            recent_powers = [1.2, 1.4, 1.5, 1.3, 1.6, 1.5]
        
        # Ensure we have at least 24 points of history for lag features
        history = list(recent_powers)
        while len(history) < 24:
            history.insert(0, history[0] if history else 1.0)
            
        predictions = []
        curr_time = start_time
        
        for step in range(1, hours_ahead + 1):
            future_time = curr_time + timedelta(hours=step)
            hour = future_time.hour
            weekday = future_time.weekday()
            is_weekend = 1 if weekday >= 5 else 0
            
            # Feature calculation
            hour_sin = math.sin(2 * math.pi * hour / 24.0)
            hour_cos = math.cos(2 * math.pi * hour / 24.0)
            day_sin = math.sin(2 * math.pi * weekday / 7.0)
            day_cos = math.cos(2 * math.pi * weekday / 7.0)
            
            # Diurnal temperature cycle
            temp = outdoor_temp_base + 4.0 * math.sin(2 * math.pi * (hour - 9) / 24.0)
            
            lag_1h = history[-1]
            lag_2h = history[-2]
            lag_24h = history[-24] if len(history) >= 24 else history[0]
            rolling_6h = history[-6:]
            rolling_mean_6h = float(np.mean(rolling_6h))
            rolling_max_6h = float(np.max(rolling_6h))
            
            features = pd.DataFrame([{
                "hour_sin": hour_sin,
                "hour_cos": hour_cos,
                "day_sin": day_sin,
                "day_cos": day_cos,
                "is_weekend": is_weekend,
                "temperature_c": temp,
                "lag_1h": lag_1h,
                "lag_2h": lag_2h,
                "lag_24h": lag_24h,
                "rolling_mean_6h": rolling_mean_6h,
                "rolling_max_6h": rolling_max_6h
            }])
            
            if self.is_ready():
                pred_kw = float(self.reg_model.predict(features)[0])
                peak_proba = float(self.clf_model.predict_proba(features)[0][1])
                is_peak = bool(peak_proba >= 0.5)
            else:
                # Heuristic fallback if models not loaded
                pred_kw = 1.0 + 1.2 * math.exp(-((hour - 20) ** 2) / 4.0)
                peak_proba = 0.8 if 18 <= hour <= 22 else 0.1
                is_peak = peak_proba >= 0.5
                
            pred_kw = max(0.2, round(pred_kw, 3))
            peak_proba = round(peak_proba, 3)
            
            # Calculate estimated solar production
            solar_kw = 0.0
            if 6 <= hour <= 18:
                solar_kw = max(0.0, round(3.2 * math.sin(math.pi * (hour - 6) / 12.0), 3))
                
            predictions.append({
                "timestamp": future_time.isoformat(),
                "hour": hour,
                "predicted_power_kw": pred_kw,
                "predicted_energy_kwh": round(pred_kw * 1.0, 3),
                "is_peak": is_peak,
                "peak_probability": peak_proba,
                "solar_estimate_kw": solar_kw
            })
            
            # Append predicted value into history for recursive autoregression
            history.append(pred_kw)
            
        return predictions


ml_service = EnergyMLService()
