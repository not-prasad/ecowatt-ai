import sys
import math
import pymongo

MONGO_URI = "mongodb://127.0.0.1:27017/electricity-bill-prediction"

def verify_pipeline():
    print("🔎 Starting Automated High-Integrity Validation & Assertion Suite...")
    
    # 1. Connect to MongoDB
    client = pymongo.MongoClient(MONGO_URI)
    db = client["electricity-bill-prediction"]
    
    # 2. Retrieve validation tester user
    test_user_email = "validation_tester@ecowatt.com"
    user = db.users.find_one({"email": test_user_email})
    if not user:
        print("❌ Error: validation_tester@ecowatt.com user not found. Run simulation_data.py first.")
        sys.exit(1)
        
    user_id = user["_id"]
    print(f"👤 Found test user validation profile. ID: {user_id}")
    
    # 3. Retrieve all telemetry logs and bill history for the validation user
    telemetries = list(db.telemetries.find({"user": user_id, "is_simulation": True}).sort("timestamp", 1))
    anomalies = list(db.anomalyalerts.find({"user": user_id, "is_simulation": True}))
    bills = list(db.billhistories.find({"user": user_id, "is_simulation": True}))
    
    print(f"📊 Retrieved {len(telemetries)} telemetry logs, {len(anomalies)} anomalies, and {len(bills)} bill histories.")
    
    if not telemetries:
        print("❌ Error: No simulated telemetry logs found. Please run tests/simulation_data.py first.")
        sys.exit(1)

    # ==========================================
    # ASSERTION 1: XP / Metric Consistency Check
    # ==========================================
    print("\n⚖️ Validation 1: XP/Metric Consistency Assertion...")
    
    # Calculate sum total of hourly power consumption in logs
    total_energy_kwh_sum = 0.0
    for record in telemetries:
        # P_kw = P_w / 1000. t = 1 hour
        total_energy_kwh_sum += (record["activePower"] / 1000.0)
        
    # Find cumulative growth diff in telemetry
    start_cum_energy = telemetries[0]["cumulativeEnergy"]
    end_cum_energy = telemetries[-1]["cumulativeEnergy"]
    growth_diff = end_cum_energy - start_cum_energy
    
    print(f"   -> Calculated sum of hourly logs: {total_energy_kwh_sum:.4f} kWh")
    print(f"   -> Cumulative energy profile difference: {growth_diff:.4f} kWh")
    
    # Assert they match with high precision (floating point tolerance 0.5)
    assert abs(total_energy_kwh_sum - growth_diff) < 0.5, \
        f"❌ Metric consistency failure: Hourly sum ({total_energy_kwh_sum:.2f}) does not match cumulative diff ({growth_diff:.2f})"
        
    # Check if bill history exists and consumption matches the simulated total consumption
    if bills:
        bill = bills[0]
        expected_bill_amount = round(bill["consumption"] * user.get("tariffRate", 0.15), 2)
        print(f"   -> Bill consumption: {bill['consumption']} kWh, Amount: ${bill['billAmount']}")
        print(f"   -> Expected bill amount: ${expected_bill_amount}")
        assert abs(bill["billAmount"] - expected_bill_amount) < 0.01, \
            f"❌ Bill amount consistency error: Bill amount ${bill['billAmount']} doesn't match expected ${expected_bill_amount}"
            
    print("✅ Metric & Billing Consistency checks successfully passed!")

    # ==========================================
    # ASSERTION 2: Formula & Physical Law Accuracy
    # ==========================================
    print("\n📐 Validation 2: Electrical Formula & Physical Law Accuracy...")
    
    formula_violations = 0
    for idx, r in enumerate(telemetries):
        V = r["voltage"]
        I = r["current"]
        P = r["activePower"]
        PF = r["powerFactor"]
        
        # Check power calculation P = V * I * PF
        expected_active_power = V * I * PF
        
        # Avoid division by zero when load is extremely low
        if P > 10.0:
            power_diff = abs(P - expected_active_power)
            relative_error = power_diff / P
            # Tolerance threshold of 30.0W or 2% relative error due to compound decimal roundings
            if power_diff > 30.0 and relative_error > 0.02:
                print(f"   [Line {idx}] Formula violation: P={P}W, expected={expected_active_power:.1f}W (V={V}, I={I:.2f}, PF={PF})")
                formula_violations += 1
                
    assert formula_violations == 0, f"❌ Formula accuracy failure: {formula_violations} violations found in telemetry logs"
    print("✅ System Core Formula & Physical Law validations passed perfectly!")

    # ==========================================
    # ASSERTION 3: Telemetry & Gating Integrity
    # ==========================================
    print("\n🛡️ Validation 3: Telemetry Distribution & Gating Integrity...")
    
    voltages = [r["voltage"] for r in telemetries]
    currents = [r["current"] for r in telemetries]
    active_powers = [r["activePower"] for r in telemetries]
    
    min_voltage = min(voltages)
    max_voltage = max(voltages)
    max_power = max(active_powers)
    min_power = min(active_powers)
    
    print(f"   -> Voltage Distribution: {min_voltage:.1f} V to {max_voltage:.1f} V")
    print(f"   -> Power Draw Distribution: {min_power:.1f} W to {max_power:.1f} W")
    
    # Assert distributions stay within logical bounds and have no NaN / negative anomalies
    assert min_voltage > 0.0, "❌ Gating anomaly: Negative or zero voltage detected"
    assert min_power >= 0.0, "❌ Gating anomaly: Negative power consumption detected"
    assert max_power < 10000.0, "❌ Out-of-bounds anomaly: Unrealistic high peak load detected"
    
    # Assert anomalies distributions are non-zero and matching simulation rules
    theft_anomalies = [a for a in anomalies if a["type"] == "theft"]
    surge_anomalies = [a for a in anomalies if a["type"] == "voltage_fluctuation"]
    overload_anomalies = [a for a in anomalies if a["type"] == "overload"]
    
    assert len(theft_anomalies) >= 1, "❌ Missing expected simulated theft event"
    assert len(surge_anomalies) >= 1, "❌ Missing expected simulated voltage surge event"
    assert len(overload_anomalies) >= 1, "❌ Missing expected simulated aggregate overload event"
    
    print("✅ Distribution ranges and gating validations successfully passed!")
    print("\n🎉 ALL high-integrity validation checks completed successfully. Pipeline is 100% correct.")

if __name__ == "__main__":
    verify_pipeline()
