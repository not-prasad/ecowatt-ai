from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import os
from dotenv import load_dotenv
import numpy as np
import pandas as pd
from datetime import datetime

from models.ml_models import MonthlyPredictor, EventCostPredictor, AnomalyDetector, TimeSeriesForecaster

# Load environment variables
load_dotenv()

app = FastAPI(title="Electricity Bill Prediction ML Engine", version="1.0.0")

# CORS configuration
origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize models
monthly_predictor = MonthlyPredictor()
event_predictor = EventCostPredictor()
anomaly_detector = AnomalyDetector()
forecaster = TimeSeriesForecaster()


# Request/Response Models
class MonthlyPredictionRequest(BaseModel):
    user_id: str
    prediction_type: str = "monthly"
    month: int
    year: int
    expected_consumption: Optional[float] = None
    tariff_rate: Optional[float] = 8.0
    weather_forecast: Optional[dict] = {}
    historical_data: Optional[List[dict]] = []

class EventPredictionRequest(BaseModel):
    user_id: str
    prediction_type: str = "event"
    event_name: str
    event_duration: float
    appliances: List[dict]
    total_consumption: float
    tariff_rate: float

class PredictionResponse(BaseModel):
    predicted_amount: float
    predicted_consumption: Optional[float] = None
    confidence: float
    model_used: str
    details: Optional[dict] = {}

@app.get("/")
async def root():
    return {
        "message": "Electricity Bill Prediction ML Engine",
        "status": "running",
        "version": "1.0.0"
    }

@app.get("/health")
async def health():
    return {"status": "healthy"}

@app.post("/predict/monthly", response_model=PredictionResponse)
async def predict_monthly(request: MonthlyPredictionRequest):
    """
    Predict monthly electricity bill based on consumption and weather data
    """
    try:
        # Prepare features
        features = {
            'month': request.month,
            'year': request.year,
            'expected_consumption': request.expected_consumption or 500.0,  # Default
            'avg_temperature': request.weather_forecast.get('averageTemperature', 25.0),
            'avg_humidity': request.weather_forecast.get('averageHumidity', 60.0),
            'tariff_rate': request.tariff_rate or 8.0
        }

        # Make prediction
        result = monthly_predictor.predict(features)
        
        return PredictionResponse(
            predicted_amount=result['predicted_amount'],
            predicted_consumption=result.get('predicted_consumption'),
            confidence=result.get('confidence', 85.0),
            model_used=result.get('model_used', 'linear_regression'),
            details=result.get('details', {})
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@app.post("/predict/event", response_model=PredictionResponse)
async def predict_event(request: EventPredictionRequest):
    """
    Predict electricity cost for a specific event based on appliances
    """
    try:
        # Prepare features
        features = {
            'event_duration': request.event_duration,
            'total_consumption': request.total_consumption,
            'tariff_rate': request.tariff_rate,
            'appliance_count': len(request.appliances),
            'total_power': sum(app.get('powerRating', 0) * app.get('quantity', 1) 
                             for app in request.appliances)
        }

        # Make prediction
        result = event_predictor.predict(features)
        
        return PredictionResponse(
            predicted_amount=result['predicted_cost'],
            predicted_consumption=request.total_consumption,
            confidence=result.get('confidence', 90.0),
            model_used=result.get('model_used', 'calculation'),
            details={
                'appliances': request.appliances,
                'event_duration': request.event_duration
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

class AnomalyRequest(BaseModel):
    voltage: float
    current: float
    active_power: float
    power_factor: float

class AnomalyResponse(BaseModel):
    is_anomaly: bool
    severity: str
    anomalies: List[str]
    model_used: str
    timestamp: str

class ForecastRequest(BaseModel):
    history: List[float]
    steps: Optional[int] = 12

class ForecastResponse(BaseModel):
    forecast: List[float]
    confidence: float
    model_used: str
    units: str

@app.post("/predict/anomaly", response_model=AnomalyResponse)
async def predict_anomaly(request: AnomalyRequest):
    """
    Detect real-time electricity grid and usage anomalies
    """
    try:
        metrics = {
            'voltage': request.voltage,
            'current': request.current,
            'active_power': request.active_power,
            'power_factor': request.power_factor
        }
        result = anomaly_detector.detect(metrics)
        return AnomalyResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Anomaly detection error: {str(e)}")

@app.post("/predict/forecast", response_model=ForecastResponse)
async def predict_forecast(request: ForecastRequest):
    """
    Forecast future hourly electricity consumption
    """
    try:
        result = forecaster.forecast(request.history, request.steps)
        return ForecastResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Forecasting error: {str(e)}")

@app.get("/models/info")
async def models_info():
    """
    Get information about loaded ML models
    """
    return {
        "monthly_predictor": {
            "type": monthly_predictor.model_type,
            "status": "loaded"
        },
        "event_predictor": {
            "type": event_predictor.model_type,
            "status": "loaded"
        },
        "anomaly_detector": {
            "type": anomaly_detector.model_type,
            "status": "loaded"
        },
        "forecaster": {
            "type": forecaster.model_type,
            "status": "loaded"
        }
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    host = os.getenv("HOST", "0.0.0.0")
    uvicorn.run(app, host=host, port=port)


