"""
AI Load Scheduling & Cost Optimization Engine.
Performs Time-of-Day (ToD) tariff optimization, solar self-consumption maximization,
and discretionary appliance load shifting.
"""
from typing import List, Dict, Any, Tuple
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.appliance import Appliance
from app.models.energy_assets import Solar, Battery, EV
from app.models.optimization import Optimization, OptimizationGoal, OptimizationStatus
from app.schemas.optimization import (
    ApplianceScheduleSlot,
    OptimizationPlanResponse,
    OptimizationResponse,
    OptimizationGenerateRequest
)


class OptimizationEngine:
    """
    Analyzes user household loads, flexible appliances, solar assets, and tariffs
    to produce mathematically optimal operating schedules and actionable recommendations.
    """

    # Typical Time-of-Day (ToD) windows
    OFF_PEAK_START = 22  # 10:00 PM to 06:00 AM
    OFF_PEAK_END = 6
    SOLAR_PEAK_START = 11 # 11:00 AM to 03:00 PM
    SOLAR_PEAK_END = 15
    EVENING_PEAK_START = 18 # 06:00 PM to 10:00 PM
    EVENING_PEAK_END = 22

    # Carbon intensity factors (kg CO2 per kWh)
    GRID_CARBON_INTENSITY = 0.82  # Standard coal-heavy baseline
    OFF_PEAK_CARBON_INTENSITY = 0.65 # Baseload/wind contribution
    SOLAR_CARBON_INTENSITY = 0.05

    def generate_plan(
        self,
        db: Session,
        user: User,
        request: OptimizationGenerateRequest
    ) -> OptimizationPlanResponse:
        appliances: List[Appliance] = db.query(Appliance).filter_by(user_id=user.id, is_active=True).all()
        solar: Solar = db.query(Solar).filter_by(user_id=user.id).first()
        battery: Battery = db.query(Battery).filter_by(user_id=user.id).first()
        ev: EV = db.query(EV).filter_by(user_id=user.id).first()

        schedules: List[ApplianceScheduleSlot] = []
        new_optimizations: List[Optimization] = []

        total_savings_inr = 0.0
        total_energy_saved_kwh = 0.0
        total_carbon_saved = 0.0

        # If user has no custom appliances, create default templates so they get immediate recommendations
        if not appliances:
            defaults = [
                Appliance(user_id=user.id, name="Washing Machine", power_watts=1500, daily_usage_hours=1.5, is_flexible=True),
                Appliance(user_id=user.id, name="Dishwasher", power_watts=1200, daily_usage_hours=1.2, is_flexible=True),
                Appliance(user_id=user.id, name="Water Geyser", power_watts=2000, daily_usage_hours=2.0, is_flexible=True),
            ]
            db.add_all(defaults)
            db.commit()
            appliances = defaults

        has_solar = solar and solar.is_installed and (solar.capacity_kw or 0) > 0

        # 1. Optimize Flexible Household Appliances
        for app in appliances:
            if not app.is_flexible:
                continue

            duration = app.daily_usage_hours or 1.0
            energy_kwh = (app.power_watts * duration) / 1000.0

            # Normal peak cost vs off-peak/solar cost
            cost_at_peak = energy_kwh * request.peak_tariff
            
            if has_solar and request.goal in [OptimizationGoal.INCREASE_RENEWABLE, OptimizationGoal.BALANCED, OptimizationGoal.SAVE_MONEY]:
                # Shift to Solar Peak (e.g. 12:00 PM)
                start_str = "12:00"
                end_hour = 12 + int(duration)
                end_min = int((duration - int(duration)) * 60)
                end_str = f"{end_hour:02d}:{end_min:02d}"
                
                cost_optimized = 0.0 # Solar generation absorbs load
                savings = cost_at_peak - cost_optimized
                carbon_saved = energy_kwh * (self.GRID_CARBON_INTENSITY - self.SOLAR_CARBON_INTENSITY)
                reason = f"Shift from evening grid peak to solar peak ({solar.capacity_kw:.1f} kW array). Runs directly on zero-cost green solar."
            else:
                # Shift to Off-Peak Night (e.g. 23:00)
                start_str = "23:00"
                end_hour = (23 + int(duration)) % 24
                end_min = int((duration - int(duration)) * 60)
                end_str = f"{end_hour:02d}:{end_min:02d}"

                cost_optimized = energy_kwh * request.off_peak_tariff
                savings = cost_at_peak - cost_optimized
                carbon_saved = energy_kwh * (self.GRID_CARBON_INTENSITY - self.OFF_PEAK_CARBON_INTENSITY)
                reason = f"Shift from peak evening tariff (₹{request.peak_tariff}/kWh) to off-peak night rate (₹{request.off_peak_tariff}/kWh)."

            total_savings_inr += savings
            total_carbon_saved += carbon_saved

            slot = ApplianceScheduleSlot(
                appliance_id=app.id,
                appliance_name=app.name,
                power_watts=app.power_watts,
                original_start_time=app.preferred_start_time or "19:00",
                recommended_start_time=start_str,
                recommended_end_time=end_str,
                estimated_cost_inr=round(cost_optimized, 2),
                off_peak_savings_inr=round(savings, 2),
                carbon_saved_kg=round(carbon_saved, 2),
                reason=reason
            )
            schedules.append(slot)

            # Persist to database as an actionable recommendation
            opt = Optimization(
                user_id=user.id,
                goal=request.goal,
                title=f"Shift {app.name} to {start_str}",
                recommendation=f"Run {app.name} between {start_str} and {end_str} instead of during peak evening demand.",
                reason=reason,
                estimated_energy_saving_kwh=round(energy_kwh * 0.1, 2), # 10% thermal/efficiency loss saved
                estimated_cost_saving_inr=round(savings, 2),
                estimated_carbon_reduction_kg=round(carbon_saved, 2),
                status=OptimizationStatus.PENDING
            )
            db.add(opt)
            new_optimizations.append(opt)

        # 2. EV Charging Optimization
        if ev and ev.has_ev:
            ev_cap = ev.battery_capacity_kwh or 30.0
            cur_soc = ev.current_charge_percent or 50.0
            charge_needed_kwh = ev_cap * ((100.0 - cur_soc) / 100.0)
            
            ev_savings = charge_needed_kwh * (request.peak_tariff - request.off_peak_tariff)
            ev_carbon = charge_needed_kwh * (self.GRID_CARBON_INTENSITY - self.OFF_PEAK_CARBON_INTENSITY)
            
            total_savings_inr += ev_savings
            total_carbon_saved += ev_carbon
            
            opt_ev = Optimization(
                user_id=user.id,
                goal=request.goal,
                title="Automate Overnight EV Charging",
                recommendation="Plug in EV overnight and schedule charging between 01:00 AM and 05:30 AM.",
                reason=f"Avoids high peak grid draw and charges {charge_needed_kwh:.1f} kWh at discounted off-peak tariff.",
                estimated_energy_saving_kwh=round(charge_needed_kwh * 0.05, 2),
                estimated_cost_saving_inr=round(ev_savings, 2),
                estimated_carbon_reduction_kg=round(ev_carbon, 2),
                status=OptimizationStatus.PENDING
            )
            db.add(opt_ev)
            new_optimizations.append(opt_ev)

        # 3. Battery Storage Arbitrage
        if battery and battery.is_installed:
            b_cap = battery.capacity_kwh or 10.0
            b_savings = (b_cap * 0.8) * (request.peak_tariff - request.off_peak_tariff)
            total_savings_inr += b_savings
            
            opt_bat = Optimization(
                user_id=user.id,
                goal=request.goal,
                title="Battery Peak Shaving & Arbitrage",
                recommendation="Charge home battery from 02:00 AM to 06:00 AM, discharge during 06:30 PM to 09:30 PM peak.",
                reason="Reduces grid reliance during max tariff periods using stored off-peak energy.",
                estimated_energy_saving_kwh=0.0,
                estimated_cost_saving_inr=round(b_savings, 2),
                estimated_carbon_reduction_kg=round(b_cap * 0.3, 2),
                status=OptimizationStatus.PENDING
            )
            db.add(opt_bat)
            new_optimizations.append(opt_bat)

        db.commit()
        for o in new_optimizations:
            db.refresh(o)

        return OptimizationPlanResponse(
            goal=request.goal.value,
            total_cost_savings_inr=round(total_savings_inr, 2),
            total_energy_savings_kwh=round(total_energy_saved_kwh, 2),
            total_carbon_saved_kg=round(total_carbon_saved, 2),
            schedules=schedules,
            created_recommendations=[OptimizationResponse.model_validate(o) for o in new_optimizations]
        )


optimization_engine = OptimizationEngine()
