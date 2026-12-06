"""
Dataset Generation and ML Training for GridAI Energy Forecasting & Peak Detection.
Generates realistic multi-seasonal smart meter time-series and trains scikit-learn models.
"""
import os
import math
import random
import numpy as np
import pandas as pd
from datetime import datetime, timedelta, timezone
import joblib
from sklearn.ensemble import RandomForestRegressor, GradientBoostingClassifier
from sklearn.metrics import mean_absolute_error, r2_score, accuracy_score
from sklearn.model_selection import train_test_split

MODEL_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "trained_models"))
DATASET_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "datasets"))

os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(DATASET_DIR, exist_ok=True)


def generate_synthetic_energy_dataset(days=90, freq_minutes=60):
    """
    Generate synthetic hourly energy consumption data over a given number of days.
    Includes:
    - Base load
    - Diurnal morning and evening peaks
    - Weekend vs weekday patterns
    - Temperature/seasonal variation
    - Random appliance spikes
    """
    print(f"Generating {days} days of synthetic energy data ({freq_minutes} min interval)...")
    start_date = datetime(2026, 1, 1, 0, 0, 0)
    total_steps = int(days * 24 * (60 / freq_minutes))
    
    records = []
    
    for step in range(total_steps):
        curr_time = start_date + timedelta(minutes=step * freq_minutes)
        hour = curr_time.hour
        weekday = curr_time.weekday() # 0-4 weekday, 5-6 weekend
        is_weekend = 1 if weekday >= 5 else 0
        day_of_year = curr_time.timetuple().tm_yday
        
        # Simulated outdoor temperature (°C) with seasonal & daily cycles
        temp = 20.0 + 8.0 * math.sin(2 * math.pi * (day_of_year - 80) / 365.0) + 5.0 * math.sin(2 * math.pi * (hour - 9) / 24.0) + np.random.normal(0, 1.5)
        
        # Base load (refrigerator, router, standby)
        base_load = 0.45 + np.random.uniform(0.0, 0.1)
        
        # Diurnal curves
        # Morning peak: 7am to 9am
        morning_peak = 1.4 * math.exp(-((hour - 8) ** 2) / 2.5)
        # Evening peak: 6pm to 10pm (earlier/different on weekends)
        peak_hour = 19.5 if is_weekend else 20.5
        evening_peak = 2.2 * math.exp(-((hour - peak_hour) ** 2) / 4.0)
        
        # Afternoon weekend activity
        weekend_boost = 0.6 * math.exp(-((hour - 13) ** 2) / 6.0) if is_weekend else 0.0
        
        # Cooling/heating load proportional to deviation from comfortable 22°C
        temp_effect = 0.08 * max(0.0, temp - 26.0) + 0.05 * max(0.0, 16.0 - temp)
        
        # Random noise / transient appliance draw
        noise = np.random.exponential(scale=0.15) if np.random.random() < 0.25 else np.random.normal(0, 0.05)
        
        power_kw = max(0.2, base_load + morning_peak + evening_peak + weekend_boost + temp_effect + noise)
        energy_kwh = power_kw * (freq_minutes / 60.0)
        
        # Solar generation during daylight hours (6 to 18)
        solar_kw = 0.0
        if 6 <= hour <= 18:
            solar_peak = 3.5 # 3.5 kW solar panel system
            solar_kw = max(0.0, solar_peak * math.sin(math.pi * (hour - 6) / 12.0) * (0.85 + 0.15 * math.sin(day_of_year)))
            # Add random cloud cover factor
            if np.random.random() < 0.2:
                solar_kw *= np.random.uniform(0.3, 0.7)
                
        # Peak indicator: defined as power_kw >= 2.8 kW (threshold for high peak stress)
        is_peak = 1 if power_kw >= 2.8 else 0
        
        records.append({
            "timestamp": curr_time.isoformat(),
            "hour": hour,
            "day_of_week": weekday,
            "is_weekend": is_weekend,
            "month": curr_time.month,
            "temperature_c": round(temp, 2),
            "power_kw": round(power_kw, 3),
            "energy_kwh": round(energy_kwh, 3),
            "solar_kw": round(solar_kw, 3),
            "is_peak": is_peak
        })
        
    df = pd.DataFrame(records)
    csv_path = os.path.join(DATASET_DIR, "smart_meter_energy_90d.csv")
    df.to_csv(csv_path, index=False)
    print(f"Dataset generated with {len(df)} rows. Saved to: {csv_path}")
    return df


def engineer_features(df):
    """
    Generate lag features and cyclical time encodings for time-series forecasting.
    """
    df = df.copy()
    # Cyclical hour encodings
    df["hour_sin"] = np.sin(2 * np.pi * df["hour"] / 24.0)
    df["hour_cos"] = np.cos(2 * np.pi * df["hour"] / 24.0)
    df["day_sin"] = np.sin(2 * np.pi * df["day_of_week"] / 7.0)
    df["day_cos"] = np.cos(2 * np.pi * df["day_of_week"] / 7.0)
    
    # Lag features
    df["lag_1h"] = df["power_kw"].shift(1)
    df["lag_2h"] = df["power_kw"].shift(2)
    df["lag_24h"] = df["power_kw"].shift(24)
    
    # Rolling stats
    df["rolling_mean_6h"] = df["power_kw"].shift(1).rolling(window=6, min_periods=1).mean()
    df["rolling_max_6h"] = df["power_kw"].shift(1).rolling(window=6, min_periods=1).max()
    
    # Drop rows with NaNs caused by lagging
    df = df.dropna().reset_index(drop=True)
    return df


def train_models():
    """
    Train:
    1. RandomForestRegressor for Next-Hour / Next-Day Power (kW) Demand Forecast
    2. GradientBoostingClassifier for Peak Demand Probability Detection
    """
    raw_df = generate_synthetic_energy_dataset(days=120, freq_minutes=60)
    featured_df = engineer_features(raw_df)
    
    feature_cols = [
        "hour_sin", "hour_cos", "day_sin", "day_cos", "is_weekend",
        "temperature_c", "lag_1h", "lag_2h", "lag_24h", "rolling_mean_6h", "rolling_max_6h"
    ]
    
    X = featured_df[feature_cols]
    y_reg = featured_df["power_kw"]
    y_clf = featured_df["is_peak"]
    
    # Split chronologically
    split_idx = int(len(X) * 0.8)
    X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
    y_reg_train, y_reg_test = y_reg.iloc[:split_idx], y_reg.iloc[split_idx:]
    y_clf_train, y_clf_test = y_clf.iloc[:split_idx], y_clf.iloc[split_idx:]
    
    print("\n--- Training Regressor (Demand Forecasting) ---")
    reg = RandomForestRegressor(n_estimators=100, max_depth=12, random_state=42, n_jobs=-1)
    reg.fit(X_train, y_reg_train)
    reg_preds = reg.predict(X_test)
    mae = mean_absolute_error(y_reg_test, reg_preds)
    r2 = r2_score(y_reg_test, reg_preds)
    print(f"Demand Forecaster -> MAE: {mae:.3f} kW, R2 Score: {r2:.3f}")
    
    print("\n--- Training Classifier (Peak Detection) ---")
    clf = GradientBoostingClassifier(n_estimators=80, max_depth=4, random_state=42)
    clf.fit(X_train, y_clf_train)
    clf_preds = clf.predict(X_test)
    acc = accuracy_score(y_clf_test, clf_preds)
    print(f"Peak Detector -> Accuracy: {acc * 100:.2f}%")
    
    # Save models and metadata
    reg_path = os.path.join(MODEL_DIR, "energy_demand_forecaster.joblib")
    clf_path = os.path.join(MODEL_DIR, "peak_demand_detector.joblib")
    meta_path = os.path.join(MODEL_DIR, "model_metadata.joblib")
    
    joblib.dump(reg, reg_path)
    joblib.dump(clf, clf_path)
    joblib.dump({
        "feature_cols": feature_cols,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "mae": float(mae),
        "r2": float(r2),
        "accuracy": float(acc)
    }, meta_path)
    
    print(f"\nModels successfully saved to {MODEL_DIR}")
    return {"mae": mae, "r2": r2, "accuracy": acc}


if __name__ == "__main__":
    train_models()
