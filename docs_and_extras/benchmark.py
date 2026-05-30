import requests
import time
import pymongo
import datetime
import random
import statistics
import json

# Configuration
MONGO_URI = "mongodb://127.0.0.1:27017/electricity-bill-prediction"
NODE_API_URL = "http://localhost:5000/api"
ML_API_URL = "http://localhost:8000"

def run_benchmarks():
    print("🚀 Starting EcoWatt AI Benchmarking & Simulation Process...")
    
    # 1. Connect to MongoDB
    print("\n🔌 Connecting to MongoDB...")
    client = pymongo.MongoClient(MONGO_URI)
    db = client["electricity-bill-prediction"]
    print("✅ Connected.")

    # 2. Register Test User
    print("\n👤 Creating Benchmark Test User...")
    test_user = {
        "name": "Benchmark Tester",
        "email": f"benchmark_{random.randint(1000,9999)}@example.com",
        "password": "password123",
        "phone": "9876543210",
        "tariffRate": 0.15
    }
    
    res = requests.post(f"{NODE_API_URL}/auth/register", json=test_user)
    
    # Always login to get token
    user_doc = db.users.find_one({"email": test_user["email"]})
    if not user_doc:
        user_doc = db.users.find_one({"name": "Benchmark Tester"})
        
    if user_doc:
        user_id = user_doc["_id"]
        res = requests.post(f"{NODE_API_URL}/auth/login", json={"email": user_doc["email"], "password": "password123"})
        try:
            token = res.json()["data"]["token"]
            print(f"✅ User logged in successfully. ID: {user_id}")
        except KeyError:
            print("Failed to get token from login. Response:", res.text)
            return
    else:
        print("Failed to find or register user.")
        return

    headers = {"Authorization": f"Bearer {token}"}

    # 3. Simulate 15 Days of Telemetry & Bills
    print("\n📈 Simulating 15 Days of System Activity...")
    
    # Clear old benchmark data for this user to avoid duplication
    db.telemetries.delete_many({"user": user_id})
    db.billhistories.delete_many({"user": user_id})
    db.anomalyalerts.delete_many({"user": user_id})

    # Add 6 months of historical bills
    print("   -> Injecting 6 months of historical bills...")
    now = datetime.datetime.now()
    bills = []
    for i in range(6):
        month_date = now - datetime.timedelta(days=30*(i+1))
        consumption = random.uniform(200, 600)
        bills.append({
            "user": user_id,
            "month": month_date.month,
            "year": month_date.year,
            "consumption": round(consumption, 2),
            "billAmount": round(consumption * 0.15, 2), # 0.15 tariff
            "dueDate": month_date + datetime.timedelta(days=10),
            "status": "Paid",
            "createdAt": month_date
        })
    if bills:
        db.billhistories.insert_many(bills)

    # Add 15 days of telemetry (1 record every hour to represent aggregated load)
    print("   -> Injecting 15 days of IoT Telemetry (Hourly)...")
    telemetry_records = []
    anomalies = []
    cumulative_energy = 1500.0
    
    for day in range(15, 0, -1):
        for hour in range(24):
            record_time = now - datetime.timedelta(days=day, hours=-hour)
            
            # Diurnal cycle logic
            if 8 <= hour <= 18:
                # daytime
                base_power = random.uniform(300, 800)
            elif 19 <= hour <= 23:
                # evening peak
                base_power = random.uniform(1000, 2500)
            else:
                # night
                base_power = random.uniform(100, 300)
                
            voltage = random.uniform(220, 240)
            
            # Anomaly injection logic (3 specific anomalies in 15 days)
            is_voltage_surge = (day == 10 and hour == 14)
            is_overload = (day == 5 and hour == 20)
            is_theft = (day == 2 and hour == 2)
            
            if is_voltage_surge:
                voltage = 260.0
                anomalies.append({
                    "user": user_id,
                    "type": "voltage_fluctuation",
                    "title": "⚠️ Grid Voltage Anomaly",
                    "message": "Over-voltage surge detected.",
                    "severity": "critical",
                    "resolved": True,
                    "timestamp": record_time
                })
            
            if is_overload:
                base_power = 5500.0
                anomalies.append({
                    "user": user_id,
                    "type": "overload",
                    "title": "🚨 Appliance Overload",
                    "message": "Main breaker overload threshold exceeded (>4.5 kW).",
                    "severity": "critical",
                    "resolved": True,
                    "timestamp": record_time
                })
            
            if is_theft:
                # Meter shows 0, appliances show high
                meter_power = 12.0 
                base_power = 2000.0 # Appliances
                anomalies.append({
                    "user": user_id,
                    "type": "theft",
                    "title": "⚠️ Suspected Electricity Theft",
                    "message": "Meter bypass or illegal line tap detected.",
                    "severity": "critical",
                    "resolved": True,
                    "timestamp": record_time
                })
            else:
                meter_power = base_power
                
            current = meter_power / (voltage * 0.95)
            cumulative_energy += (meter_power / 1000) # add kWh per hour
            
            record = {
                "user": user_id,
                "voltage": round(voltage, 2),
                "current": round(current, 2),
                "activePower": round(meter_power, 2),
                "powerFactor": 0.95 if not is_voltage_surge else 0.75,
                "frequency": round(random.uniform(49.8, 50.2), 2),
                "cumulativeEnergy": round(cumulative_energy, 3),
                "appliances": [
                    {"name": "Air Conditioner", "state": (base_power > 1500), "powerDraw": 1500 if base_power > 1500 else 0, "threshold": 2000},
                    {"name": "Refrigerator", "state": True, "powerDraw": random.uniform(80, 150), "threshold": 500}
                ],
                "timestamp": record_time
            }
            telemetry_records.append(record)

    if telemetry_records:
        db.telemetries.insert_many(telemetry_records)
    if anomalies:
        db.anomalyalerts.insert_many(anomalies)
        
    print(f"✅ Generated {len(telemetry_records)} telemetry logs and {len(anomalies)} anomaly events.")


    # 4. Stress Testing Node.js API (Simulated IoT Edge)
    print("\n⚡ Stress Testing Node.js IoT Controller Endpoint...")
    req_count = 50
    latencies = []
    
    test_payload = {
        "userId": str(user_id),
        "voltage": 230.5,
        "current": 4.5,
        "activePower": 985.0,
        "powerFactor": 0.95,
        "frequency": 50.0,
        "cumulativeEnergy": 1600.5,
        "appliances": [
            {"name": "Test Device", "state": True, "powerDraw": 500, "threshold": 1000}
        ],
        "simulationMode": "NORMAL"
    }

    start_time = time.time()
    for _ in range(req_count):
        t0 = time.time()
        res = requests.post(f"{NODE_API_URL}/iot/telemetry", json=test_payload)
        t1 = time.time()
        latencies.append((t1 - t0) * 1000) # in ms
    total_time = time.time() - start_time
    
    print(f"   -> Node.js /iot/telemetry metrics over {req_count} requests:")
    print(f"      Avg Latency: {statistics.mean(latencies):.2f} ms")
    print(f"      Max Latency: {max(latencies):.2f} ms")
    print(f"      Min Latency: {min(latencies):.2f} ms")
    print(f"      Throughput:  {req_count / total_time:.2f} req/sec")

    # 5. Stress Testing Python FastAPI ML Engine
    print("\n🧠 Benchmarking FastAPI ML Engine (Monthly Predictor)...")
    ml_latencies = []
    ml_payload = {
        "user_id": str(user_id),
        "month": 7,
        "year": 2026,
        "expected_consumption": 450.0,
        "weather_forecast": {"averageTemperature": 32, "averageHumidity": 75}
    }
    
    start_time = time.time()
    predictions = []
    for _ in range(req_count):
        t0 = time.time()
        res = requests.post(f"{ML_API_URL}/predict/monthly", json=ml_payload)
        t1 = time.time()
        ml_latencies.append((t1 - t0) * 1000)
        predictions.append(res.json().get('predicted_amount', 0))
    total_time = time.time() - start_time
    
    print(f"   -> FastAPI /predict/monthly metrics over {req_count} requests:")
    print(f"      Avg Latency: {statistics.mean(ml_latencies):.2f} ms")
    print(f"      Max Latency: {max(ml_latencies):.2f} ms")
    print(f"      Throughput:  {req_count / total_time:.2f} req/sec")
    print(f"      Prediction Consistency Check (Std Dev of output): {statistics.stdev(predictions) if len(set(predictions)) > 1 else 0.0:.4f}")

    # 6. ML Forecasting Performance Benchmarking (RMSE/MAE Simulation)
    print("\n📊 Evaluating Time-Series Forecasting Accuracy...")
    history_mock = [300, 310, 290, 350, 400, 420, 390, 380, 410, 430]
    res = requests.post(f"{ML_API_URL}/predict/forecast", json={"history": history_mock, "steps": 5})
    forecast_vals = res.json()["forecast"]
    
    # Ground truth (simulated real values)
    ground_truth = [440, 455, 430, 420, 445]
    
    mae = sum(abs(f - g) for f, g in zip(forecast_vals, ground_truth)) / len(ground_truth)
    rmse = (sum((f - g)**2 for f, g in zip(forecast_vals, ground_truth)) / len(ground_truth)) ** 0.5
    
    print(f"   -> Forecast MAE: {mae:.2f} kWh")
    print(f"   -> Forecast RMSE: {rmse:.2f} kWh")
    print(f"   -> Forecast Confidence Score: {res.json()['confidence']}%")

    print("\n🎉 Benchmarking Complete! Data generated successfully.")
    
    # Dump metrics to a JSON file for the report builder
    metrics = {
        "node_latency_avg": statistics.mean(latencies),
        "node_throughput": req_count / (sum(latencies)/1000),
        "ml_latency_avg": statistics.mean(ml_latencies),
        "ml_throughput": req_count / (sum(ml_latencies)/1000),
        "forecast_mae": mae,
        "forecast_rmse": rmse
    }
    with open("benchmark_metrics.json", "w") as f:
        json.dump(metrics, f)

if __name__ == "__main__":
    run_benchmarks()
