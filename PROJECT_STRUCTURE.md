# 📁 Project Structure

Complete folder structure for the Electricity Bill Prediction application.

```
Electricity Bill Prediction ML and DT/
│
├── 📁 client/                          # React Frontend
│   ├── 📁 src/
│   │   ├── 📁 components/
│   │   │   ├── Navbar.jsx              # Navigation component
│   │   │   └── PrivateRoute.jsx       # Protected route wrapper
│   │   ├── 📁 context/
│   │   │   └── AuthContext.jsx         # Authentication context
│   │   ├── 📁 pages/
│   │   │   ├── Dashboard.jsx           # Main dashboard with charts
│   │   │   ├── Login.jsx               # Login page
│   │   │   ├── Register.jsx            # Registration page
│   │   │   ├── Predictions.jsx         # Prediction forms
│   │   │   ├── History.jsx             # Bill history management
│   │   │   ├── Savings.jsx             # Savings suggestions
│   │   │   └── Profile.jsx             # User profile settings
│   │   ├── 📁 utils/
│   │   │   └── api.js                  # Axios API configuration
│   │   ├── App.jsx                     # Main app component
│   │   ├── main.jsx                    # React entry point
│   │   └── index.css                   # Global styles + Tailwind
│   ├── index.html                      # HTML template
│   ├── package.json                    # Dependencies
│   ├── vite.config.js                  # Vite configuration
│   ├── tailwind.config.js              # Tailwind CSS config
│   ├── postcss.config.js               # PostCSS config
│   └── env.template                    # Environment template
│
├── 📁 server/                          # Node.js Backend
│   ├── 📁 config/
│   │   └── db.js                       # MongoDB connection
│   ├── 📁 controllers/
│   │   ├── authController.js           # Auth logic (register/login)
│   │   ├── predictionController.js     # Prediction endpoints
│   │   ├── historyController.js        # Bill history CRUD
│   │   └── savingsController.js        # Savings calculations
│   ├── 📁 middleware/
│   │   └── auth.js                      # JWT authentication middleware
│   ├── 📁 models/
│   │   ├── User.js                     # User schema
│   │   ├── BillHistory.js              # Bill history schema
│   │   └── Prediction.js               # Prediction records schema
│   ├── 📁 routes/
│   │   ├── auth.js                     # Auth routes
│   │   ├── predictions.js               # Prediction routes
│   │   ├── history.js                   # History routes
│   │   ├── savings.js                   # Savings routes
│   │   └── bills.js                     # Bill routes (placeholder)
│   ├── server.js                        # Express server entry point
│   ├── package.json                     # Dependencies
│   └── env.template                     # Environment template
│
├── 📁 ml-engine/                       # Python FastAPI ML Service
│   ├── 📁 models/
│   │   ├── 📁 saved_models/             # Trained model storage
│   │   ├── __init__.py
│   │   └── ml_models.py                # ML model implementations
│   ├── main.py                          # FastAPI application
│   ├── requirements.txt                 # Python dependencies
│   ├── env.template                     # Environment template
│   └── README.md                        # ML engine documentation
│
├── README.md                            # Main project documentation
├── QUICKSTART.md                        # Quick start guide
├── PROJECT_STRUCTURE.md                 # This file
└── .gitignore                           # Git ignore rules

```

## 🔑 Key Files Explained

### Frontend (Client)
- **App.jsx**: Main router and app structure
- **AuthContext.jsx**: Global authentication state management
- **Dashboard.jsx**: Main dashboard with Chart.js visualizations
- **Predictions.jsx**: Forms for monthly and event predictions
- **api.js**: Centralized Axios configuration with interceptors

### Backend (Server)
- **server.js**: Express app setup, middleware, routes
- **authController.js**: User registration, login, profile management
- **predictionController.js**: Calls ML engine API, stores predictions
- **historyController.js**: CRUD operations for bill history
- **savingsController.js**: Generates savings suggestions
- **auth.js**: JWT token verification middleware

### ML Engine
- **main.py**: FastAPI app with prediction endpoints
- **ml_models.py**: 
  - `MonthlyPredictor`: Linear regression for monthly bills
  - `EventCostPredictor`: Calculation-based event cost estimation

## 🔄 Data Flow

1. **User Registration/Login** → Server → MongoDB → JWT Token
2. **Bill Prediction** → Client → Server → ML Engine → Prediction Result
3. **Bill History** → Client → Server → MongoDB → Display Charts
4. **Savings Suggestions** → Server → Analyze History → Generate Suggestions

## 📊 Database Collections

- **users**: User accounts and profiles
- **billhistories**: Historical bill records
- **predictions**: Prediction records for tracking

## 🚀 API Flow

```
Client (React) 
  ↓ HTTP Request
Server (Express) 
  ↓ JWT Verification
  ↓ Business Logic
  ↓ HTTP Request (for predictions)
ML Engine (FastAPI)
  ↓ ML Model Processing
  ↓ Response
Server 
  ↓ Store in MongoDB
  ↓ Response
Client
  ↓ Update UI
```

## 🛠️ Technology Stack Summary

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, Chart.js |
| Backend | Node.js, Express, MongoDB, JWT |
| ML Engine | Python, FastAPI, scikit-learn |
| Database | MongoDB |
| Authentication | JWT (jsonwebtoken) |
| HTTP Client | Axios |
| Charts | Chart.js, react-chartjs-2 |

