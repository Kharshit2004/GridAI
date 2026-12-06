"""Train meter-specific forecasts and analyze persisted smart-meter readings."""

from __future__ import annotations

import math
from datetime import datetime, timedelta, timezone
from typing import Any, Sequence

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor

MINIMUM_HISTORY_HOURS = 72
MINIMUM_ANOMALY_BASELINE = 24


def _features(target_time: pd.Timestamp, history: Sequence[float]) -> list[float]:
    hour = target_time.hour
    weekday = target_time.dayofweek
    recent = list(history[-6:])
    return [
        math.sin(2 * math.pi * hour / 24),
        math.cos(2 * math.pi * hour / 24),
        math.sin(2 * math.pi * weekday / 7),
        math.cos(2 * math.pi * weekday / 7),
        float(weekday >= 5),
        float(history[-1]),
        float(history[-2]),
        float(history[-24]),
        float(np.mean(recent)),
        float(np.max(recent)),
    ]


def _hourly_history(readings: Sequence[Any]) -> pd.Series:
    frame = pd.DataFrame(
        {
            "timestamp": pd.to_datetime([r.timestamp for r in readings], utc=True),
            "power_kw": [float(r.power_kw) for r in readings],
        }
    )
    frame = frame.dropna().sort_values("timestamp").drop_duplicates("timestamp")
    if frame.empty:
        return pd.Series(dtype=float)
    hourly = frame.set_index("timestamp")["power_kw"].resample("1h").mean()
    hourly = hourly.asfreq("1h").interpolate(method="time", limit=2)
    return hourly


def _train_models(hourly: pd.Series):
    powers = hourly.to_numpy(dtype=float)
    features, targets = [], []
    for index in range(24, len(hourly)):
        features.append(_features(hourly.index[index], powers[:index]))
        targets.append(float(powers[index]))

    x = np.asarray(features, dtype=float)
    y = np.asarray(targets, dtype=float)
    regressor = RandomForestRegressor(
        n_estimators=100, min_samples_leaf=2, random_state=42, n_jobs=1
    )
    regressor.fit(x, y)
    peak_threshold = float(np.quantile(y, 0.9))
    labels = (y >= peak_threshold).astype(int)
    classifier = None
    if len(np.unique(labels)) == 2 and np.bincount(labels, minlength=2).min() >= 3:
        classifier = RandomForestClassifier(
            n_estimators=100, min_samples_leaf=2, class_weight="balanced",
            random_state=42, n_jobs=1,
        )
        classifier.fit(x, labels)
    return regressor, classifier, peak_threshold, len(y)


def _forecast(hourly: pd.Series, hours_ahead: int) -> dict[str, Any]:
    regressor, classifier, peak_threshold, sample_count = _train_models(hourly)
    history = hourly.to_numpy(dtype=float).tolist()
    forecast = []
    for offset in range(1, hours_ahead + 1):
        target_time = hourly.index[-1] + pd.Timedelta(hours=offset)
        features = np.asarray([_features(target_time, history)], dtype=float)
        power = max(0.0, float(regressor.predict(features)[0]))
        if classifier is not None:
            peak_class_index = list(classifier.classes_).index(1)
            peak_probability = float(classifier.predict_proba(features)[0][peak_class_index])
        else:
            scale = max(float(np.std(hourly.to_numpy(dtype=float))) * 0.2, 0.05)
            peak_probability = 1 / (1 + math.exp(-max(-30, min(30, (power - peak_threshold) / scale))))
        point = {
            "timestamp": target_time.to_pydatetime(),
            "predicted_power_kw": round(power, 3),
            "predicted_energy_kwh": round(power, 3),
            "is_peak": power >= peak_threshold,
            "peak_probability": round(peak_probability, 3),
        }
        forecast.append(point)
        history.append(power)

    peak_point = max(forecast, key=lambda point: point["predicted_power_kw"])
    return {
        "forecast": forecast,
        "forecast_total_kwh": round(sum(p["predicted_energy_kwh"] for p in forecast), 3),
        "predicted_peak_demand_kw": peak_point["predicted_power_kw"],
        "predicted_peak_at": peak_point["timestamp"],
        "peak_threshold_kw": round(peak_threshold, 3),
        "training_samples": sample_count,
    }


def _detect_anomalies(readings: Sequence[Any], limit: int = 20) -> tuple[list[dict[str, Any]], str]:
    samples = list(readings[-5000:])
    anomalies = []
    for index in range(MINIMUM_ANOMALY_BASELINE, len(samples)):
        history = np.asarray([float(r.power_kw) for r in samples[max(0, index - 60):index]])
        observed = float(samples[index].power_kw)
        median = float(np.median(history))
        mad = float(np.median(np.abs(history - median)))
        scale = 1.4826 * mad
        if scale < 1e-6:
            scale = float(np.std(history))
        if scale < 1e-6:
            continue
        score = abs(observed - median) / scale
        if score >= 3.5 and abs(observed - median) >= 0.5:
            anomalies.append({
                "reading_id": samples[index].id,
                "timestamp": samples[index].timestamp,
                "observed_power_kw": round(observed, 3),
                "baseline_power_kw": round(median, 3),
                "score": round(score, 2),
                "kind": "HIGH_CONSUMPTION" if observed > median else "LOW_CONSUMPTION",
                "severity": "high" if score >= 6 else "moderate",
            })
    anomalies = anomalies[-limit:]
    status = "anomaly" if anomalies and anomalies[-1]["reading_id"] == samples[-1].id else "normal"
    if len(samples) < MINIMUM_ANOMALY_BASELINE + 1:
        status = "insufficient_data"
    return anomalies, status


def _recommendations(
    hourly: pd.Series,
    forecast_result: dict[str, Any] | None,
    anomalies: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    recommendations = []
    if anomalies and anomalies[-1]["kind"] == "HIGH_CONSUMPTION":
        recommendations.append({
            "code": "CHECK_UNEXPECTED_LOAD",
            "priority": "high",
            "title": "Check the recent increase in power use",
            "message": (
                f"The latest reading is {anomalies[-1]['score']:.1f} robust standard deviations "
                "above this meter's recent baseline. Check high-draw appliances and confirm the reading."
            ),
        })

    if forecast_result:
        future = forecast_result["forecast"]
        threshold = forecast_result["peak_threshold_kw"]
        peak = max(future, key=lambda point: point["predicted_power_kw"])
        low = min(future, key=lambda point: point["predicted_power_kw"])
        if peak["predicted_power_kw"] >= threshold and peak["timestamp"] != low["timestamp"]:
            recommendations.append({
                "code": "SHIFT_FLEXIBLE_LOAD",
                "priority": "medium",
                "title": "Move flexible use away from the predicted peak",
                "message": (
                    f"The meter-trained forecast peaks near {peak['timestamp'].strftime('%H:%M UTC')} "
                    f"at {peak['predicted_power_kw']:.2f} kW. If practical, run flexible loads nearer "
                    f"{low['timestamp'].strftime('%H:%M UTC')}, forecast at {low['predicted_power_kw']:.2f} kW."
                ),
            })

        recent_mean = float(hourly.tail(24).mean())
        forecast_mean = forecast_result["forecast_total_kwh"] / max(len(future), 1)
        if recent_mean > 0 and forecast_mean > recent_mean * 1.15:
            recommendations.append({
                "code": "REVIEW_RISING_DEMAND",
                "priority": "medium",
                "title": "Review the rising demand trend",
                "message": "Forecast hourly demand is over 15% above the recent hourly average. Review scheduled and standby loads.",
            })

    if not recommendations and forecast_result:
        recommendations.append({
            "code": "NO_IMMEDIATE_ACTION",
            "priority": "low",
            "title": "No unusual demand pattern detected",
            "message": "Recent readings show no high-consumption anomaly and the forecast does not indicate a material peak shift.",
        })
    return recommendations


class SmartMeterMLService:
    """Analyze persisted meter data; never uses simulator output as a prediction."""

    def analyze(self, meter_id: str, readings: Sequence[Any], hours_ahead: int = 24) -> dict[str, Any]:
        ordered = sorted(readings, key=lambda reading: reading.timestamp)
        now = datetime.now(timezone.utc)
        hourly = _hourly_history(ordered)
        forecast_result = None
        forecast_ready = False
        reason = None

        if not ordered:
            reason = "No readings have been collected for this meter."
        elif hourly.empty or len(hourly.dropna()) < MINIMUM_HISTORY_HOURS:
            reason = f"At least {MINIMUM_HISTORY_HOURS} hourly periods are required before training a meter-specific forecast."
        elif hourly.isna().any():
            reason = "Recent meter history has gaps that are too large to forecast reliably."
        else:
            latest_timestamp = ordered[-1].timestamp
            if latest_timestamp.tzinfo is None:
                latest_timestamp = latest_timestamp.replace(tzinfo=timezone.utc)
            age = now - latest_timestamp.astimezone(timezone.utc)
            if age > timedelta(minutes=30):
                reason = "The latest meter reading is over 30 minutes old; restart ingestion before forecasting."
            else:
                forecast_result = _forecast(hourly, hours_ahead)
                forecast_ready = True

        anomalies, anomaly_status = _detect_anomalies(ordered)
        recommendations = _recommendations(hourly, forecast_result, anomalies)
        return {
            "meter_id": meter_id,
            "generated_at": now,
            "forecast_ready": forecast_ready,
            "forecast_status": "ready" if forecast_ready else "insufficient_data",
            "forecast_message": reason,
            "historical_hours": int(hourly.dropna().shape[0]),
            "forecast": forecast_result["forecast"] if forecast_result else [],
            "forecast_total_kwh": forecast_result["forecast_total_kwh"] if forecast_result else None,
            "predicted_peak_demand_kw": forecast_result["predicted_peak_demand_kw"] if forecast_result else None,
            "predicted_peak_at": forecast_result["predicted_peak_at"] if forecast_result else None,
            "peak_threshold_kw": forecast_result["peak_threshold_kw"] if forecast_result else None,
            "training_samples": forecast_result["training_samples"] if forecast_result else 0,
            "anomaly_status": anomaly_status,
            "anomalies": anomalies,
            "recommendations": recommendations,
        }


smart_meter_ml_service = SmartMeterMLService()
