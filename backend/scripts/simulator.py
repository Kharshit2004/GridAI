"""
GridAI Smart Meter Simulator
Simulates real-time energy consumption for a household and pushes to the backend API.
"""
import os
import time
import math
import random
import httpx
from datetime import datetime, timezone

# Configuration
API_BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8000/api")
EMAIL = os.getenv("SIMULATOR_EMAIL", "stage5user@gmail.com")
PASSWORD = os.getenv("SIMULATOR_PASSWORD", "testpass123")
INTERVAL_SECONDS = 5  # Send a reading every 5 seconds for demo purposes


def login():
    """Authenticate and get a JWT token. Register if not found."""
    print(f"Logging in as {EMAIL}...")
    response = httpx.post(f"{API_BASE_URL}/auth/login", data={
        "username": EMAIL,
        "password": PASSWORD
    })
    
    if response.status_code == 200:
        token = response.json().get("access_token")
        print("Successfully authenticated.")
        return token
    else:
        print(f"Login failed: {response.text}. Attempting registration...")
        reg_resp = httpx.post(f"{API_BASE_URL}/auth/register", json={
            "full_name": "Simulator Node",
            "email": EMAIL,
            "password": PASSWORD
        })
        if reg_resp.status_code == 201:
            # We need to verify it since our endpoints require verification
            print("Registered. Simulating email verification by directly modifying DB...")
            # Rather than hack the DB here, let's just use the /verify-email endpoint if we can get the code.
            # But we don't have the code easily without DB access.
            # Let's just do a quick DB update using python inside this script.
            import sqlite3 # MySQL is used! We can't do this easily.
            # Wait, if verification is required, let me just print instructions.
            print("Please manually verify the user or disable verification for testing.")
            return None
            
        return None


def generate_reading(hour, minute):
    """
    Generate a realistic load reading based on the time of day.
    Simulates a typical diurnal curve: low at night, morning peak, evening peak.
    """
    # Base load (fridge, standby devices)
    base_load = 0.5
    
    # Time of day factor (0 to 24)
    t = hour + minute / 60.0
    
    # Morning peak (7am - 9am)
    morning_peak = 1.5 * math.exp(-((t - 8) ** 2) / 2)
    
    # Evening peak (6pm - 10pm)
    evening_peak = 2.5 * math.exp(-((t - 20) ** 2) / 4)
    
    # Random noise (appliances turning on/off)
    noise = random.uniform(0, 0.4)
    
    power_kw = base_load + morning_peak + evening_peak + noise
    
    # If the interval is 5 seconds, the energy in kWh is Power * (5/3600)
    # But for visualization sake, let's artificially inflate energy_kwh slightly 
    # so the dashboard numbers move noticeably. Let's act like 1 tick = 15 minutes of energy
    energy_kwh = power_kw * (15 / 60)
    
    return round(power_kw, 3), round(energy_kwh, 3)


def run_simulator(token):
    """Loop indefinitely, sending readings."""
    print(f"Starting Smart Meter Simulation. Pushing data every {INTERVAL_SECONDS} seconds...")
    headers = {"Authorization": f"Bearer {token}"}
    
    # For demo purposes, we will fast-forward time to show a full day curve quickly
    simulated_hour = 0
    simulated_minute = 0
    
    while True:
        power_kw, energy_kwh = generate_reading(simulated_hour, simulated_minute)
        
        payload = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "energy_kwh": energy_kwh,
            "power_kw": power_kw,
            "source": "SIMULATED"
        }
        
        try:
            resp = httpx.post(f"{API_BASE_URL}/energy/ingest", json=payload, headers=headers)
            if resp.status_code == 201:
                print(f"[Simulated Time: {simulated_hour:02d}:{simulated_minute:02d}] Pushed: {power_kw} kW, {energy_kwh} kWh")
            else:
                print(f"Failed to push: {resp.status_code} {resp.text}")
        except Exception as e:
            print(f"Connection error: {e}")
            
        # Fast forward simulated time by 30 minutes every tick
        simulated_minute += 30
        if simulated_minute >= 60:
            simulated_minute -= 60
            simulated_hour += 1
            if simulated_hour >= 24:
                simulated_hour = 0
                
        time.sleep(INTERVAL_SECONDS)


if __name__ == "__main__":
    token = login()
    if token:
        run_simulator(token)
    else:
        print("Cannot start simulator without authentication.")
