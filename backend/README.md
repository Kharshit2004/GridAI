# Running the GridAI Smart Meter Pipeline

## One-time setup

1. Make sure the MySQL database configured in `backend/.env` is running and the database exists.
2. Install backend packages:

   ```bash
   cd backend
   source venv/bin/activate
   pip install -r requirements.txt
   ```

3. Install Mosquitto if needed. On macOS, use `brew install mosquitto`.
4. `backend/.env` is configured for a local broker at `127.0.0.1:1883`. Set `MQTT_USERNAME` and `MQTT_PASSWORD` only if your broker requires authentication.

## Run the complete pipeline

Start each process in its own terminal from the project root.

**Terminal 1 — Mosquitto broker(Run only for first time)**

```bash
cd backend
mosquitto -c mosquitto.conf
```

**Terminal 2 — FastAPI backend**

```bash
cd backend
source venv/bin/activate
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The backend subscribes to `gridai/smartmeter/+` and creates the smart-meter readings table in the configured GridAI database.

**Terminal 3 — Continuous smart-meter simulator**

From the project root, open a third terminal and run:

```bash
cd backend
source venv/bin/activate
python3 -m pip install -r requirements.txt
python scripts/smart_meter_simulator.py --mqtt --continuous --interval 5 --meter-id SM001
```

The simulator publishes one JSON reading to `gridai/smartmeter/SM001` every five seconds. `--continuous` keeps it running; stop it with Ctrl+C. For a finite test, omit `--continuous` and pass `--num-readings 5`.

**Terminal 4 — Next.js frontend**

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`, sign in through the existing GridAI login, and open the dashboard. The Smart Meter panel refreshes telemetry every five seconds and model insights every minute. Set `NEXT_PUBLIC_SMART_METER_ID` in the frontend environment to display a different meter; it defaults to `SM001`.

## Smart-meter APIs

Use a GridAI bearer token from the existing login flow for these authenticated endpoints:

- `GET /api/smartmeters/latest?meter_id=SM001`
- `GET /api/smartmeters/recent?meter_id=SM001&limit=50`
- `GET /api/smartmeters/SM001/readings?limit=50`
- `GET /api/smartmeters/SM001/insights?hours_ahead=24`

The insights response includes the meter-trained consumption forecast, predicted peak demand, recent anomaly checks, and rule-based recommendations. Forecasts require at least 72 hours of usable meter history. The simulator produces telemetry; the backend trains and runs the ML analysis separately.

## Phase tests

Run from `backend` with the local broker running for the MQTT tests:

```bash
source venv/bin/activate
python -m unittest tests.test_smartmeter_mqtt tests.test_smartmeter_ingestion tests.test_smartmeter_ml -v
```

Run the dashboard lint/build checks from `frontend`:

```bash
npx eslint components/SmartMeterPanel.js app/dashboard/page.js
npx eslint components/SmartMeterPanel.js app/dashboard/page.js
```
