# ML Engine - Electricity Bill Prediction

FastAPI-based machine learning service for electricity bill predictions.

## Setup

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Create `.env` file from `.env.example`:
```bash
cp .env.example .env
```

4. Run the server:
```bash
python main.py
# Or with uvicorn directly:
uvicorn main:app --reload --port 8000
```

## API Endpoints

- `GET /` - Root endpoint
- `GET /health` - Health check
- `POST /predict/monthly` - Monthly bill prediction
- `POST /predict/event` - Event cost estimation
- `GET /models/info` - Model information

## Models

- **MonthlyPredictor**: Uses Linear Regression for monthly bill predictions
- **EventCostPredictor**: Calculation-based model for event cost estimation

