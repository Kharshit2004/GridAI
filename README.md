# Run GridAI Locally

## Prerequisites

- **Python**: 3.10 or higher
- **Node.js**: v18 or higher (with npm)
- **MySQL**: 8.0+ running locally on port 3306
- **Mosquitto MQTT Broker**: Installed via Homebrew (`brew install mosquitto`) or your system package manager

---

## One-Time Setup

### 1. Database Configuration
1. Start your local MySQL service.
2. Create the database:
   ```sql
   CREATE DATABASE gridai;
   ```
3. Configure `backend/.env` (copy from `backend/.env.example` if not present):
   ```bash
   cp backend/.env.example backend/.env
   ```
   Ensure `DB_NAME`, `DB_USER`, and `DB_PASSWORD` match your MySQL setup.

### 2. Backend Setup & Database Migration
Set up the Python virtual environment, install dependencies, and create database tables:
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python init_db.py
```
*(Optional)* Create simulator user:
```bash
python scripts/setup_sim_user.py
```

### 3. Frontend Setup
Install frontend dependencies:
```bash
cd ../frontend
npm install
```
Ensure `frontend/.env.local` exists (copy from `frontend/.env.example` if needed).

---

## Running the Application

Open **4 separate terminal windows** from the repository root:

### Terminal 1: Mosquitto MQTT Broker(Can be skipped)
```bash
cd backend
mosquitto -c mosquitto.conf
```
*Listens on `localhost:1883` for smart meter telemetry.*

### Terminal 2: FastAPI Backend
```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
*API available at [http://localhost:8000](http://localhost:8000) | Interactive docs at [http://localhost:8000/docs](http://localhost:8000/docs).*

### Terminal 3: Smart-Meter Telemetry Simulator
```bash
cd backend
source venv/bin/activate
python scripts/smart_meter_simulator.py --mqtt --continuous --interval 5 --meter-id SM001
```
*Publishes simulated smart meter telemetry to MQTT every 5 seconds.*

### Terminal 4: Next.js Frontend
```bash
cd frontend
npm run dev
```
*Web application available at [http://localhost:3000](http://localhost:3000).*

---

## Accessing the Dashboard

1. Navigate to **[http://localhost:3000](http://localhost:3000)** in your browser.
2. Sign up or log in.
3. Access the Smart Meter panel to view real-time metrics, consumption forecasts, anomaly alerts, and recommendations.
# GridAI
