# ⚡ Optimized Electricity Bill Prediction Using Machine Learning and Deep Learning Techniques

A full-stack MERN application with Python ML engine for predicting electricity bills and providing savings suggestions.

## 🏗️ Project Structure

```
.
├── client/          # React + Tailwind Frontend
├── server/          # Node.js + Express Backend
├── ml-engine/       # Python FastAPI ML Service
└── README.md
```

## 🚀 Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Chart.js, React Router
- **Backend**: Node.js, Express, MongoDB, JWT Authentication
- **ML Engine**: Python, FastAPI, scikit-learn, TensorFlow

## 📋 Features

1. ✅ User Authentication (JWT)
2. ✅ Monthly Bill Prediction (via Python ML API)
3. ✅ Event Cost Estimation (via Python API)
4. ✅ User History Storage in MongoDB
5. ✅ Savings Suggestions
6. ✅ Dashboard with Charts (Chart.js)

## 🛠️ Setup Instructions

### Prerequisites

- Node.js (v16+)
- Python (v3.8+)
- MongoDB (local or Atlas)
- npm/yarn

### 1. Backend Setup (Server)

```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm run dev
```

Server runs on `http://localhost:5000`

### 2. Frontend Setup (Client)

```bash
cd client
npm install
cp .env.example .env
# Edit .env with your API URL
npm run dev
```

Client runs on `http://localhost:3000`

### 3. ML Engine Setup

```bash
cd ml-engine
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python main.py
```

ML Engine runs on `http://localhost:8000`

## 📝 Environment Variables

### Server (.env)
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/electricity-bill-prediction
JWT_SECRET=your_secret_key
JWT_EXPIRE=7d
ML_ENGINE_URL=http://localhost:8000
CLIENT_URL=http://localhost:3000
```

### Client (.env)
```env
VITE_API_URL=http://localhost:5000/api
```

### ML Engine (.env)
```env
PORT=8000
HOST=0.0.0.0
CORS_ORIGINS=http://localhost:3000,http://localhost:5000
```

## 🎯 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

### Predictions
- `POST /api/predictions/monthly` - Predict monthly bill
- `POST /api/predictions/event` - Estimate event cost
- `GET /api/predictions` - Get prediction history

### History
- `POST /api/history` - Add bill history
- `GET /api/history` - Get bill history
- `GET /api/history/stats` - Get statistics
- `PUT /api/history/:id` - Update bill
- `DELETE /api/history/:id` - Delete bill

### Savings
- `GET /api/savings/suggestions` - Get savings suggestions
- `POST /api/savings/calculate` - Calculate potential savings

## 🧪 Testing

1. Start MongoDB
2. Start ML Engine: `cd ml-engine && python main.py`
3. Start Server: `cd server && npm run dev`
4. Start Client: `cd client && npm run dev`
5. Open `http://localhost:3000`
6. Register a new account
7. Add bill history
8. Make predictions
9. View savings suggestions

## 📦 Database Models

- **User**: User authentication and profile
- **BillHistory**: Historical bill records
- **Prediction**: Prediction records

## 🤖 ML Models

- **MonthlyPredictor**: Linear Regression for monthly predictions
- **EventCostPredictor**: Calculation-based event cost estimation

## 🔒 Security

- JWT-based authentication
- Password hashing with bcrypt
- Protected routes
- CORS configuration

## 📄 License

ISC

## 👨‍💻 Development

### Running in Development Mode

1. Terminal 1: `cd ml-engine && python main.py`
2. Terminal 2: `cd server && npm run dev`
3. Terminal 3: `cd client && npm run dev`

### Building for Production

**Client:**
```bash
cd client
npm run build
```

**Server:**
```bash
cd server
npm start
```

**ML Engine:**
```bash
cd ml-engine
uvicorn main:app --host 0.0.0.0 --port 8000
```

## 🐛 Troubleshooting

- Ensure MongoDB is running
- Check all environment variables are set
- Verify all services are running on correct ports
- Check CORS settings if API calls fail

