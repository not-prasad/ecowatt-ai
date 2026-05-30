# 🚀 Quick Start Guide

Get the Electricity Bill Prediction application up and running in minutes!

## Prerequisites Check

Before starting, ensure you have:
- ✅ Node.js (v16+) installed
- ✅ Python (v3.8+) installed
- ✅ MongoDB running (local or Atlas connection string)
- ✅ npm or yarn package manager

## Step-by-Step Setup

### 1️⃣ Start MongoDB

**Option A: Local MongoDB**
```bash
# If MongoDB is installed locally, start the service
# Windows: MongoDB should run as a service
# Mac/Linux: mongod
```

**Option B: MongoDB Atlas**
- Use your Atlas connection string in the `.env` file

### 2️⃣ Start ML Engine (Terminal 1)

```bash
cd ml-engine
python -m venv venv

# Windows
venv\Scripts\activate

# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt
cp env.template .env
python main.py
```

✅ ML Engine should be running on `http://localhost:8000`

### 3️⃣ Start Backend Server (Terminal 2)

```bash
cd server
npm install
cp env.template .env
# Edit .env and set your MONGODB_URI and JWT_SECRET
npm run dev
```

✅ Server should be running on `http://localhost:5000`

### 4️⃣ Start Frontend Client (Terminal 3)

```bash
cd client
npm install
cp env.template .env
npm run dev
```

✅ Client should be running on `http://localhost:3000`

## 🎯 First Steps

1. **Open Browser**: Navigate to `http://localhost:3000`

2. **Register Account**:
   - Click "Register"
   - Fill in your details
   - Set your tariff rate (default: $0.12/kWh)

3. **Add Bill History**:
   - Go to "History" page
   - Click "Add Bill"
   - Enter past bill data

4. **Make Predictions**:
   - Go to "Predictions" page
   - Try monthly prediction or event cost estimation

5. **View Savings**:
   - Go to "Savings" page
   - See personalized suggestions

## 🔧 Troubleshooting

### Port Already in Use
- Change ports in respective `.env` files
- Update CORS settings if needed

### MongoDB Connection Error
- Check MongoDB is running
- Verify connection string in `server/.env`
- Test connection: `mongosh "your_connection_string"`

### ML Engine Not Responding
- Check Python version: `python --version`
- Verify all dependencies installed: `pip list`
- Check port 8000 is available

### CORS Errors
- Ensure all services are running
- Check CORS_ORIGINS in `ml-engine/.env`
- Verify CLIENT_URL in `server/.env`

## 📝 Environment Variables Quick Reference

### Server (.env)
```env
MONGODB_URI=mongodb://localhost:27017/electricity-bill-prediction
JWT_SECRET=change_this_to_random_string
ML_ENGINE_URL=http://localhost:8000
```

### Client (.env)
```env
VITE_API_URL=http://localhost:5000/api
```

### ML Engine (.env)
```env
PORT=8000
CORS_ORIGINS=http://localhost:3000,http://localhost:5000
```

## ✅ Verification Checklist

- [ ] MongoDB is running
- [ ] ML Engine responds at `http://localhost:8000/health`
- [ ] Server responds at `http://localhost:5000/api/health`
- [ ] Client loads at `http://localhost:3000`
- [ ] Can register/login
- [ ] Can add bill history
- [ ] Can make predictions
- [ ] Charts display on dashboard

## 🎉 You're All Set!

The application is now running. Start by adding your bill history to get accurate predictions and savings suggestions!

