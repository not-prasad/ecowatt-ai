import datetime
import random
import sys
import pymongo

MONGO_URI = "mongodb://127.0.0.1:27017/electricity-bill-prediction"

def simulate_data():
    print("🚀 Running Synthetic Historical Simulation Script...")
    
    # 1. Connect to MongoDB
    client = pymongo.MongoClient(MONGO_URI)
    db = client["electricity-bill-prediction"]
    
    # 2. Find or create a benchmark validation user
    test_user_email = "validation_tester@ecowatt.com"
    valid_password_hash = "$2a$10$k7fHwwWBabXx1m74ZlibQudOkBR4vTb0iEAnT87fpykcDJiDIUTni" # bcrypt hash of 'password123'
    
    user = db.users.find_one({"email": test_user_email})
    if not user:
        print("👤 Creating benchmark validation user...")
        user_id = db.users.insert_one({
            "name": "Validation Tester",
            "email": test_user_email,
            "password": valid_password_hash,
            "phone": "9876543210",
            "tariffRate": 0.15,
            "averageMonthlyConsumption": 350.0,
            "createdAt": datetime.datetime.now() - datetime.timedelta(days=45)
        }).inserted_id
        user = db.users.find_one({"_id": user_id})
    else:
        print("👤 Benchmark validation user already exists. Updating password hash to match 'password123'...")
        db.users.update_one({"_id": user["_id"]}, {"$set": {"password": valid_password_hash}})
    
    user_id = user["_id"]
    print(f"✅ User ID: {user_id}")
    
    # Clean old simulated validation telemetry
    print("🧹 Cleaning old simulation records...")
    db.telemetries.delete_many({"user": user_id, "is_simulation": True})
    db.anomalyalerts.delete_many({"user": user_id, "is_simulation": True})
    db.billhistories.delete_many({"user": user_id, "is_simulation": True})
    
    # 3. Generate 35 Days of Telemetry Data
    print("📈 Generating 35 days of synthetic historical telemetry (hourly intervals)...")
    now = datetime.datetime.now()
    telemetry_records = []
    anomaly_events = []
    
    # Start cumulative energy at 1000.0 kWh
    cumulative_energy = 1000.0
    
    # Simulate day by day
    for day in range(35, 0, -1):
        # We can introduce seasonal progression or growth trend
        # e.g., slightly increasing baseline power as days pass to simulate growth/seasonal warmth
        growth_factor = 1.0 + (35 - day) * 0.005 # 1.0 to 1.175
        
        # Determine day type: Normal, Zero usage (vacation), Anomaly heavy, Peak overload
        day_type = "normal"
        if day in [30, 31]:
            day_type = "zero_usage" # vacation mode / zero task/appliance completion
        elif day == 20:
            day_type = "voltage_surge"
        elif day == 15:
            day_type = "appliance_overload"
        elif day == 5:
            day_type = "meter_bypass"
            
        for hour in range(24):
            record_time = now - datetime.timedelta(days=day) + datetime.timedelta(hours=hour)
            
            # Base voltage
            voltage = random.uniform(225, 235)
            frequency = random.uniform(49.9, 50.1)
            power_factor = random.uniform(0.92, 0.98)
            
            # Define appliance states & power draws dynamically
            appliances = [
                {"name": "Refrigerator", "state": True, "powerDraw": random.uniform(100, 180), "threshold": 300},
                {"name": "Air Conditioner", "state": False, "powerDraw": 0, "threshold": 2200},
                {"name": "Lighting & Router", "state": True, "powerDraw": random.uniform(50, 120), "threshold": 200}
            ]
            
            # Base power active based on hour (Diurnal profile)
            if day_type == "zero_usage":
                # Vacation mode: Refrigerator cycling low, everything else off
                active_power = random.uniform(20, 50)
                appliances[0]["powerDraw"] = active_power * 0.8
                appliances[2]["state"] = False
                appliances[2]["powerDraw"] = 0
            else:
                if 0 <= hour <= 6:
                    # Late night low draw
                    active_power = random.uniform(120, 250)
                elif 7 <= hour <= 17:
                    # Daytime moderate usage
                    active_power = random.uniform(300, 700)
                    if random.random() > 0.5:
                        appliances[1]["state"] = True
                        appliances[1]["powerDraw"] = random.uniform(1200, 1600)
                        active_power += appliances[1]["powerDraw"]
                else:
                    # Evening peak
                    active_power = random.uniform(1000, 2200)
                    appliances[1]["state"] = True
                    appliances[1]["powerDraw"] = random.uniform(1500, 1800)
                    active_power += appliances[1]["powerDraw"]
            
            # Apply growth factor to normal days
            if day_type != "zero_usage":
                active_power *= growth_factor
                
            # Inject edge cases & custom anomalies
            if day_type == "voltage_surge" and hour == 14:
                voltage = random.uniform(265, 280) # Extreme Grid Voltage Surge
                power_factor = 0.78
                anomaly_events.append({
                    "user": user_id,
                    "type": "voltage_fluctuation",
                    "title": "⚠️ Grid Voltage Surge Anomaly",
                    "message": f"Dangerous grid voltage spike detected: {voltage:.1f} V",
                    "severity": "critical",
                    "resolved": True,
                    "timestamp": record_time,
                    "is_simulation": True
                })
                
            if day_type == "appliance_overload" and hour == 19:
                active_power = 6500.0 # Extreme overload exceeding safe bounds (> 5 kW)
                appliances[1]["state"] = True
                appliances[1]["powerDraw"] = 5200.0
                anomaly_events.append({
                    "user": user_id,
                    "type": "overload",
                    "title": "🚨 Main Breaker Overload Warning",
                    "message": "Aggregate power load has exceeded high threshold limit.",
                    "severity": "critical",
                    "resolved": True,
                    "timestamp": record_time,
                    "is_simulation": True
                })
                
            if day_type == "meter_bypass" and hour == 12:
                # Meter theft: appliances draw high, but activePower shows near 0
                appliances[1]["state"] = True
                appliances[1]["powerDraw"] = 1800.0
                actual_draw = 2200.0
                active_power = 15.0 # Bypass fraud
                anomaly_events.append({
                    "user": user_id,
                    "type": "theft",
                    "title": "⚠️ Suspected Meter Bypass Detection",
                    "message": "Grid load mismatch. Energy bypass or fraud pattern observed.",
                    "severity": "critical",
                    "resolved": False,
                    "timestamp": record_time,
                    "is_simulation": True
                })
                
            # Calculate current (I = P / (V * PF))
            current = active_power / (voltage * power_factor)
            
            # Update cumulative energy dynamically (E_kwh = (P_w / 1000) * t_hours)
            energy_kwh = (active_power / 1000.0) * 1.0
            cumulative_energy += energy_kwh
            
            # Format record matching model/Telemetry.js schema
            record = {
                "user": user_id,
                "voltage": round(voltage, 2),
                "current": round(current, 2),
                "activePower": round(active_power, 2),
                "powerFactor": round(power_factor, 2),
                "frequency": round(frequency, 2),
                "cumulativeEnergy": round(cumulative_energy, 3),
                "appliances": appliances,
                "timestamp": record_time,
                "is_simulation": True
            }
            telemetry_records.append(record)

    # 4. Insert records into MongoDB
    if telemetry_records:
        db.telemetries.insert_many(telemetry_records)
    if anomaly_events:
        db.anomalyalerts.insert_many(anomaly_events)
        
    print(f"📊 Seeding completed! Injected {len(telemetry_records)} telemetry logs and {len(anomaly_events)} anomaly events.")
    
    # 5. Seed historical monthly bills & predictions based on dynamically calculated cumulative usage
    print("🧾 Seeding historical bills and monthly predictions dynamically...")
    
    # Clean old predictions & bill histories for this simulated user
    db.predictions.delete_many({"user": user_id, "is_simulation": True})
    
    # Month 5 (May 2026) is based on actual telemetry
    total_consumption = cumulative_energy - 1000.0
    bill_amount = total_consumption * user.get("tariffRate", 0.15)
    
    # Recent simulated month bill (corresponds to current telemetry month)
    recent_bill = {
        "user": user_id,
        "month": str((now - datetime.timedelta(days=15)).month),
        "year": (now - datetime.timedelta(days=15)).year,
        "consumption": round(total_consumption, 2),
        "billAmount": round(bill_amount, 2),
        "predictedAmount": round(total_consumption * 0.98 * 0.15, 2),
        "predictionAccuracy": 98.0,
        "weatherData": {
            "averageTemperature": 32.5,
            "averageHumidity": 75.0
        },
        "usagePattern": {
            "peakHours": 180,
            "offPeakHours": 540
        },
        "is_simulation": True
    }
    
    # Historical months (e.g. Dec 2025, Jan, Feb, Mar, Apr 2026)
    hist_months = [
        {"month": "12", "year": 2025, "consumption": 310.0, "temp": 22.0, "hum": 60.0},
        {"month": "1", "year": 2026, "consumption": 295.0, "temp": 20.5, "hum": 58.0},
        {"month": "2", "year": 2026, "consumption": 320.0, "temp": 24.0, "hum": 62.0},
        {"month": "3", "year": 2026, "consumption": 360.0, "temp": 28.5, "hum": 65.0},
        {"month": "4", "year": 2026, "consumption": 410.0, "temp": 31.0, "hum": 70.0}
    ]
    
    all_bills = []
    all_predictions = []
    
    for hm in hist_months:
        cons = hm["consumption"]
        b_amt = cons * 0.15
        pred_cons = cons * random.uniform(0.95, 1.05)
        pred_amt = pred_cons * 0.15
        acc = 100.0 - abs((pred_amt - b_amt)/b_amt)*100.0
        
        all_bills.append({
            "user": user_id,
            "month": hm["month"],
            "year": hm["year"],
            "consumption": round(cons, 2),
            "billAmount": round(b_amt, 2),
            "predictedAmount": round(pred_amt, 2),
            "predictionAccuracy": round(acc, 2),
            "weatherData": {
                "averageTemperature": hm["temp"],
                "averageHumidity": hm["hum"]
            },
            "usagePattern": {
                "peakHours": int(cons * 0.25),
                "offPeakHours": int(cons * 0.75)
            },
            "is_simulation": True
        })
        
        all_predictions.append({
            "user": user_id,
            "predictionType": "monthly",
            "inputData": {
                "month": hm["month"],
                "year": hm["year"],
                "expectedConsumption": round(cons, 2),
                "weatherForecast": {
                    "averageTemperature": hm["temp"],
                    "averageHumidity": hm["hum"]
                }
            },
            "predictedAmount": round(pred_amt, 2),
            "predictedConsumption": round(pred_cons, 2),
            "confidence": round(acc, 2),
            "modelUsed": "Random Forest Regressor",
            "is_simulation": True,
            "createdAt": datetime.datetime(hm["year"], int(hm["month"]), 1)
        })
        
    # Append the recent bill and its prediction
    all_bills.append(recent_bill)
    all_predictions.append({
        "user": user_id,
        "predictionType": "monthly",
        "inputData": {
            "month": recent_bill["month"],
            "year": recent_bill["year"],
            "expectedConsumption": round(total_consumption, 2),
            "weatherForecast": {
                "averageTemperature": 32.5,
                "averageHumidity": 75.0
            }
        },
        "predictedAmount": recent_bill["predictedAmount"],
        "predictedConsumption": round(total_consumption * 0.98, 2),
        "confidence": 98.0,
        "modelUsed": "Linear Regression",
        "is_simulation": True,
        "createdAt": now - datetime.timedelta(days=15)
    })
    
    # Future prediction for upcoming month (June 2026)
    all_predictions.append({
        "user": user_id,
        "predictionType": "monthly",
        "inputData": {
            "month": "6",
            "year": 2026,
            "expectedConsumption": 450.0,
            "weatherForecast": {
                "averageTemperature": 34.0,
                "averageHumidity": 78.0
            }
        },
        "predictedAmount": round(450.0 * 1.02 * 0.15, 2),
        "predictedConsumption": 459.0,
        "confidence": 94.5,
        "modelUsed": "Random Forest Regressor",
        "is_simulation": True,
        "createdAt": now
    })

    # Future prediction for July 2026
    all_predictions.append({
        "user": user_id,
        "predictionType": "monthly",
        "inputData": {
            "month": "7",
            "year": 2026,
            "expectedConsumption": 480.0,
            "weatherForecast": {
                "averageTemperature": 35.5,
                "averageHumidity": 80.0
            }
        },
        "predictedAmount": round(480.0 * 1.03 * 0.15, 2),
        "predictedConsumption": 494.4,
        "confidence": 96.0,
        "modelUsed": "Random Forest Regressor",
        "is_simulation": True,
        "createdAt": now + datetime.timedelta(days=30)
    })
    
    if all_bills:
        db.billhistories.insert_many(all_bills)
    if all_predictions:
        db.predictions.insert_many(all_predictions)
        
    print(f"✅ Successfully seeded {len(all_bills)} monthly bills and {len(all_predictions)} predictions.")

if __name__ == "__main__":
    simulate_data()
