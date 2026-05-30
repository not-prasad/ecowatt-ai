# EcoWatt AI - Project Architecture & Technology Analysis

This document provides a comprehensive technical analysis of the EcoWatt AI Smart Energy Management system. It outlines the role, purpose, and interaction of every technology stack and module utilized in the project.

---

## 1. Technologies & Modules Explained

### Frontend (User Interface & Visualization)
The frontend serves as the primary interaction point for end-users to monitor energy usage, view predictions, and manage alerts.

*   **React.js (via Vite)**
    *   **Purpose:** Builds the dynamic, Single Page Application (SPA) user interface.
    *   **Why Selected:** React's component-based architecture allows for reusable UI elements (like charts, metric cards). Vite is used over Create React App (CRA) for significantly faster Hot Module Replacement (HMR) and optimized build times.
    *   **Interaction:** Consumes REST APIs from the Node.js backend and maintains real-time WebSocket connections for live telemetry.
*   **Tailwind CSS**
    *   **Purpose:** Utility-first CSS framework for rapid and responsive UI styling.
    *   **Why Selected:** Eliminates the need for custom CSS files, ensuring consistent design systems and fast prototyping of complex dashboard layouts.
*   **Chart.js / Recharts**
    *   **Purpose:** Renders dynamic data visualization on the dashboard.
    *   **Why Selected:** Essential for rendering real-time appliance-wise power consumption graphs, historical usage trends, and predictive analytics in an easily digestible visual format.

### Backend (Server & Business Logic)
The backend acts as the central nervous system, orchestrating data between the IoT devices, ML engine, database, and frontend.

*   **Node.js & Express.js**
    *   **Purpose:** Handles all HTTP routing, REST API endpoints, user authentication, and business logic.
    *   **Why Selected:** Node.js offers a non-blocking, event-driven architecture that is highly efficient for handling numerous concurrent IoT data streams and API requests.
    *   **Interaction:** Validates incoming IoT data, queries the ML Engine for predictions, reads/writes to MongoDB, and dispatches notifications via third-party services.
*   **REST APIs**
    *   **Purpose:** Standardized communication protocol.
    *   **Why Selected:** Ensures a decoupled architecture where the frontend, IoT simulator, and ML engine can communicate statelessly.

### Database (Data Persistence)
*   **MongoDB**
    *   **Purpose:** NoSQL database used to store user profiles, historical energy consumption records, generated bills, and alert logs.
    *   **Why Selected:** The schema-less nature of MongoDB (using JSON-like BSON documents) is perfectly suited for storing time-series IoT data which can vary in structure.
    *   **Interaction:** Accessed by the Node.js backend using the Mongoose ODM (Object Data Modeling) library for structured schemas and validation.

### Machine Learning (Predictive Analytics)
The ML engine provides intelligent insights into future electricity costs and usage patterns.

*   **Python (FastAPI / Flask)**
    *   **Purpose:** Hosts the machine learning models as an independent microservice.
    *   **Why Selected:** Python is the industry standard for data science. Isolating it as a microservice prevents ML computational overhead from blocking the main Node.js event loop.
*   **Scikit-learn, Pandas, NumPy**
    *   **Purpose:** Data preprocessing and algorithm execution. Pandas and NumPy handle data manipulation (cleaning sensor data arrays), while Scikit-learn provides the core predictive models (like Decision Trees or Random Forests).
    *   **Interaction:** The Node.js server sends a payload of recent usage data to the ML microservice via an HTTP POST request. The ML engine processes this array and returns a JSON response containing the predicted bill and optimization suggestions.

### IoT (Hardware & Sensors)
Although physically simulated in this project phase, the architecture is designed for real hardware integration.

*   **ESP32 / NodeMCU**
    *   **Purpose:** The central microcontroller unit (MCU) that sits at the edge.
    *   **Why Selected:** Contains built-in Wi-Fi capabilities, making it ideal for IoT communication. It reads analog/digital data from sensors and transmits it to the server.
*   **Current & Voltage Sensors**
    *   **Purpose:** Measures the real-time electrical current (Amps) and voltage (Volts) drawn by appliances.
    *   **Why Selected:** Essential for calculating Power (Watts = Volts × Amps) and total Energy Consumption (kWh).
*   **Relay Modules**
    *   **Purpose:** Acts as an electronic switch.
    *   **Interaction:** Allows the system to physically cut off power to specific appliances if an overload or theft anomaly is detected.

### Communication (Data Transmission)
*   **MQTT Protocol (IoT Standard)**
    *   **Purpose:** Lightweight messaging protocol for small sensors.
    *   **Why Selected:** Uses extremely low bandwidth and power, perfect for constrained IoT devices sending continuous telemetry.
*   **WebSockets (Socket.io)**
    *   **Purpose:** Bidirectional, real-time communication between the Node.js server and the React frontend.
    *   **Interaction:** When the server receives a new reading from an IoT device, it instantly "pushes" this data over WebSockets to the React app, updating the charts without requiring the user to refresh the page.

### Notifications (Alerts & Warnings)
*   **Firebase Cloud Messaging (FCM)**
    *   **Purpose:** Delivers native Web Push Notifications directly to the user's browser or mobile device.
    *   **Interaction:** Uses a registered Service Worker to receive alerts even when the dashboard tab is closed.
*   **Telegram Bot Integration**
    *   **Purpose:** Delivers real-time critical alerts via the Telegram messaging app.
    *   **Why Selected:** A highly reliable, free alternative to SMS (like Twilio). The Node.js server utilizes the Telegram Bot API to instantly push warnings about power overloads directly to the user's phone.

---

## 2. Complete Project Workflow & Data Flow

### A. Data Flow from Sensor to Dashboard (IoT Pipeline)
1.  **Collection:** The ESP32 MCU reads analog values from the Current and Voltage sensors attached to appliances.
2.  **Transmission:** The ESP32 formats this data into a JSON payload (e.g., `{ appliance: "AC", power: 1500W }`) and transmits it via MQTT or HTTP to the Node.js backend.
3.  **Processing:** The Express.js backend receives the payload, validates it, and saves the historical record into MongoDB.
4.  **Real-Time Push:** Simultaneously, the backend emits this payload via Socket.io to the connected React frontend.
5.  **Visualization:** The React dashboard intercepts the WebSocket event and smoothly updates the Chart.js graphs to reflect the live power usage.

### B. How ML Prediction Works
1.  **Trigger:** When a user requests a prediction on the dashboard, the React frontend hits the backend `/api/predict` endpoint.
2.  **Aggregation:** The Node.js server queries MongoDB to aggregate the user's historical daily usage data over the past month.
3.  **Inference:** Node.js sends this aggregated historical data payload via a REST POST request to the Python ML microservice (running on port 8000).
4.  **Prediction:** The Python engine loads a pre-trained Decision Tree model. It feeds the historical data into the model to predict the energy consumption for the remainder of the billing cycle.
5.  **Response:** The Python server responds with the predicted kWh and estimated cost (in INR), which is routed back through Node.js to the user's dashboard.

### C. How Notifications are Triggered (Anomaly Detection)
1.  **Monitoring:** The Node.js server constantly evaluates incoming IoT telemetry against predefined thresholds (e.g., maximum safe wattage).
2.  **Detection:** If a sudden power spike occurs (e.g., Power > 5000W), the backend identifies this as an "Overload" anomaly.
3.  **Dispatch:** The `notificationService` module takes over. It concurrently dispatches the alert via:
    *   **WebSockets:** Instantly shows a red alert toast on the active dashboard.
    *   **FCM:** Pushes a native browser notification via the service worker.
    *   **Telegram:** Fires an HTTP POST request to the Telegram Bot API, pushing a message to the user's mobile app.

### D. How Optimization Recommendations are Generated
1.  **Analysis:** The Python ML engine periodically analyzes the time-series data of individual appliances.
2.  **Pattern Recognition:** It looks for inefficiencies, such as an Air Conditioner running continuously during cool nighttime hours, or standby power drain from TVs.
3.  **Recommendation Generation:** Based on heuristic rules and historical comparisons, the system generates actionable text (e.g., "Switching off the AC between 2 AM and 5 AM could save you ₹450 this month.").
4.  **Delivery:** These recommendations are retrieved by the backend and displayed on the "Energy Insights" section of the React dashboard.
