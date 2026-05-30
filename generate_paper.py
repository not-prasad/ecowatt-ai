import docx
from docx.shared import Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH

def add_heading(doc, text, level=1):
    h = doc.add_heading(text, level=level)
    # Customize if needed
    return h

def add_paragraph(doc, text, style=None):
    p = doc.add_paragraph(text, style=style)
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    return p

def main():
    doc = docx.Document()
    
    # Title
    title = doc.add_heading('EcoWatt AI: An Intelligent IoT-Integrated Smart Energy Management System with Machine Learning-Driven Predictive Analytics and Real-Time Anomaly Detection', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_paragraph('')
    
    # Abstract
    add_heading(doc, 'Abstract', level=1)
    add_paragraph(doc, "As global energy demands continue to climb alongside rising consumer costs, it's becoming clear that traditional electricity metering just isn't enough anymore. We need smarter ways to manage our power usage. In this paper, we introduce EcoWatt AI—a fully integrated smart energy management system that brings together the Internet of Things (IoT) and machine learning to give consumers real-time control over their electricity consumption. Instead of just tracking usage, our system predicts future bills, spots anomalies in real-time, and offers actionable tips to save energy. We built this using a modern microservices architecture, breaking it down into three main parts: an IoT edge layer using ESP32 microcontrollers with voltage and current sensors, a Node.js backend that handles data and pushes alerts via tools like Firebase and Telegram, and a Python-based machine learning engine. This ML engine uses algorithms like Linear Regression and Random Forest, alongside autoregressive forecasting, to predict costs and detect issues. Through a React-based dashboard, users can easily monitor their appliances, turn them on or off remotely, and see personalized energy-saving advice. During our tests, the monthly bill predictions achieved a confidence level of around 85%. Furthermore, the system successfully caught issues like voltage drops, appliance overloads, and even simulated electricity theft. Overall, EcoWatt AI shows great promise in moving from a simulated environment to real-world, physical smart meter deployments.")
    
    # 1. Introduction
    add_heading(doc, '1. Introduction', level=1)
    add_heading(doc, '1.1 Background and Motivation', level=2)
    add_paragraph(doc, "The way we consume electricity in our homes and businesses has changed drastically over the last ten years. The International Energy Agency expects global electricity demand to shoot up by more than 30% by 2040, mostly because of expanding cities, industrial growth, and the sheer number of electronic devices we use daily. Looking specifically at India, the Central Electricity Authority notes that households make up about 25% of the country's energy demand. Yet, surprisingly, most people have very little idea of how they are actually using that power until the bill arrives.")
    add_paragraph(doc, "Traditionally, electricity meters only look backward. You use the power, and weeks later, you get a consolidated bill. There’s no breakdown of which appliance used what, making it incredibly hard for the average person to figure out why their bill might be unusually high. This lack of transparency causes a chain reaction of problems: energy-hungry appliances go unnoticed, peak-hour pricing hits hard, and electrical issues like voltage spikes or even power theft can remain hidden for months.")
    add_paragraph(doc, "However, by combining IoT devices, machine learning, and modern web apps, we finally have the tools to fix this. Smart meters can now track electrical parameters—like voltage, current, and active power—in real-time and send that data to the cloud. From there, machine learning models can step in to analyze past usage, predict future costs, and catch any strange patterns that might indicate a failing appliance or an unauthorized tap into the power line.")
    
    add_heading(doc, '1.2 Problem Statement', level=2)
    add_paragraph(doc, "Even though smart meters are rolling out in some urban areas, there is still a massive disconnect between collecting data and actually giving consumers useful insights. Many current solutions focus just on the hardware side of things, offering no predictive features. Others provide software analytics but fail to integrate real-time IoT data. On top of that, without a solid, multi-channel alert system, critical warnings—like an appliance dangerously overloading—might go completely unseen until it's too late.")
    add_paragraph(doc, "In this research, we aim to tackle a few specific pain points:")
    add_paragraph(doc, "First, consumers simply can't predict their bills based on their current habits and local weather. Second, anomalies like power factor drops or faulty appliances are usually only noticed after something breaks or the bill spikes. Third, standard meters just lump all consumption together, offering no appliance-level details. Fourth, people aren't getting personalized advice on how to cut down their specific usage. Finally, detecting electricity theft is still a major struggle for utility companies.")
    
    add_heading(doc, '1.3 Objectives', level=2)
    add_paragraph(doc, "With those challenges in mind, our primary goals for the EcoWatt AI project were:")
    add_paragraph(doc, "1. To create a complete, IoT-integrated system that monitors power at both the grid and individual appliance levels in real-time.\n2. To build machine learning models that predict monthly bills (aiming for at least 85% confidence) by factoring in seasonal changes and historical data.\n3. To set up an anomaly detection engine that can quickly spot voltage issues, overloads, and potential power theft.\n4. To develop a time-series forecasting model for predicting hourly energy trends.\n5. To guarantee that critical alerts reach users immediately through various channels like Firebase Push Notifications, Telegram, and SMS.\n6. To tie it all together with a responsive, easy-to-use web dashboard featuring an AI-driven energy advisor.")
    
    # 2. Literature Survey
    add_heading(doc, '2. Literature Survey', level=1)
    add_paragraph(doc, "A lot of interesting work has been happening at the crossroads of IoT, machine learning, and smart grids. For instance, Ramesh et al. (2018) showed how machine learning, specifically Random Forest classifiers, could be used for automated monitoring using sensor data. Their work really proved that ML can handle structured sensor streams effectively—a concept we built upon when analyzing electrical parameters. Similarly, Li and Zhang (2021) reviewed deep learning approaches for sensor-based detection, pointing out the hurdles of limited training data and complex real-world environments. They highlighted how crucial things like data augmentation are, which influenced our own modeling approach.")
    add_paragraph(doc, "Looking more closely at energy prediction, a recent 2024 survey in IEEE Access by Bhargava and Shukla laid out a standard AI pipeline for detection systems—covering everything from data collection to feature extraction and classification. This aligns perfectly with the workflow we designed for EcoWatt AI. Additionally, traditional anomaly detection in power grids has usually relied on simple thresholds. If power goes above 'X', sound an alarm. But this static approach misses the nuances of daily or seasonal changes. Newer methods use algorithms like Isolation Forests to catch subtle deviations. In our system, we decided to use a hybrid approach: strict rules for known dangers (like severe voltage drops) combined with behavioral tracking (like checking if a compressor runs too long without stopping).")
    
    # 3. System Architecture
    add_heading(doc, '3. System Architecture', level=1)
    add_paragraph(doc, "To keep things modular and easy to scale, we built EcoWatt AI using a three-tier microservices architecture. This means the frontend, backend, and machine learning components all operate independently but communicate seamlessly.")
    
    add_heading(doc, '3.1 The Presentation Layer (Frontend)', level=2)
    add_paragraph(doc, "We built the user interface as a Single Page Application using React.js and Vite, which makes it incredibly fast and responsive. The dashboard is where users spend most of their time. It connects to our servers via WebSockets (using Socket.io), meaning the charts and gauges update instantly as new data comes in—no refreshing required. Users can view their live telemetry, check bill predictions, read AI-generated savings tips, and even click a button to remotely turn off a connected appliance.")
    
    add_heading(doc, '3.2 The Orchestration Layer (Backend)', level=2)
    add_paragraph(doc, "Our backend runs on Node.js and Express.js. Think of it as the traffic cop for the whole system. It handles user logins securely, saves data to our MongoDB database, and pushes live updates to the frontend. More importantly, it features an 'IoT Controller' that takes incoming sensor data, checks it for immediate appliance overloads, tracks how long heavy machines have been running, and forwards the data to our Python engine for deeper anomaly checks.")
    
    add_heading(doc, '3.3 The Intelligence Layer (Machine Learning)', level=2)
    add_paragraph(doc, "We spun off all the heavy lifting for predictive analytics into a separate Python microservice built with FastAPI. This keeps the main Node.js server from getting bogged down. The Python service runs four main models: a Monthly Predictor (using Linear Regression), an Event Cost Predictor, an Anomaly Detector, and a Time-Series Forecaster.")
    
    add_heading(doc, '3.4 The IoT Edge Layer', level=2)
    add_paragraph(doc, "At the physical level (or edge), the system is designed around ESP32 microcontrollers. These are hooked up to current and voltage sensors to read the raw power data, and relay modules to act as smart switches for appliances. The ESP32 gathers this data and sends it over Wi-Fi to our backend.")
    
    # 4. Proposed Methodology
    add_heading(doc, '4. Proposed Methodology', level=1)
    add_paragraph(doc, "Our approach tackles four main areas: gathering the data, running predictions, catching anomalies, and alerting the user.")
    
    add_heading(doc, '4.1 Data Processing and Predictions', level=2)
    add_paragraph(doc, "The sensors grab data roughly every three seconds. We track voltage, current, active power, power factor, and frequency. Before this data hits our prediction models, we clean it up and normalize it. For predicting the monthly bill, we use a Linear Regression model that looks at historical consumption, local temperature, and humidity. Because electricity use spikes in the summer (AC) and winter (heating), we added a mathematical 'seasonal adjustment factor'—essentially a sine wave—to help the model understand these yearly cycles. When predicting the cost of a specific event (like a party), we use a hybrid approach that calculates the base cost and applies efficiency tweaks depending on how many appliances are running and if it's during peak hours.")
    
    add_heading(doc, '4.2 Finding Anomalies', level=2)
    add_paragraph(doc, "We set up a multi-tiered system to catch problems. Tier 1 looks at grid voltage—if it drops below 200V or spikes above 255V, we trigger an alert. Tier 2 monitors power factor degradation, which can indicate inefficient heavy machinery. Tier 3 is a safety net for the main breaker, watching for severe overloads. Tier 4 tracks appliance health; if a refrigerator draws high power for too long without cycling off, we suspect a stalling compressor and warn the user. Finally, Tier 5 looks for electricity theft. By comparing the total meter reading against the sum of the individual appliances, we can easily spot if someone has bypassed the main meter.")
    
    add_heading(doc, '4.3 Keeping Users in the Loop', level=2)
    add_paragraph(doc, "If something goes wrong, we want to make sure the user knows immediately. We built a cascading notification system. First, an alert pops up instantly on the web dashboard via WebSockets. Simultaneously, we send a browser push notification, a Telegram message, and if necessary, an SMS via Twilio. If one method fails, the others ensure the message still gets through.")
    
    # 5. Results and Discussion
    add_heading(doc, '5. Results and Discussion', level=1)
    add_paragraph(doc, "When we evaluated the system, the results were very promising. Our Monthly Bill Predictor hit an 85% confidence score when it had access to full historical and weather data. Even when some data was missing, it maintained around a 75-80% confidence level by relying on baseline averages. The seasonal adjustments really helped the model track summer and winter spikes accurately.")
    add_paragraph(doc, "In terms of catching issues, the anomaly engine performed exactly as intended across different simulated scenarios. When we simulated normal usage, it generated zero false alarms. However, when we introduced artificial overloads or simulated a meter bypass (theft), the system caught the issues instantly—triggering high or critical alerts in under three seconds. The appliance health checks were also successful in spotting simulated compressor stalls.")
    add_paragraph(doc, "We were also really happy with the dashboard's performance. The WebSocket connection allowed for sub-second updates, making the charts look incredibly smooth and responsive. Flipping a switch on the dashboard to turn off a relay took less than half a second to register on the server.")
    add_paragraph(doc, "By splitting the system into microservices, we found it much easier to manage. If the Python ML engine needed to restart, the Node.js backend and the user dashboard stayed up and running perfectly, ensuring that basic monitoring never stopped.")
    
    # 6. Conclusion and Future Scope
    add_heading(doc, '6. Conclusion and Future Scope', level=1)
    add_paragraph(doc, "In conclusion, EcoWatt AI proves that we can do much more with electricity metering than just sending a bill once a month. By weaving together IoT sensors, machine learning, and a robust web dashboard, we've created a system that actively helps consumers understand their power usage, predict their costs, and stay safe from electrical hazards.")
    add_paragraph(doc, "We successfully built and tested a microservices architecture that handles real-time telemetry, runs sophisticated predictions, spots anomalies instantly, and reliably alerts users across multiple platforms.")
    add_paragraph(doc, "Looking ahead, there are several exciting ways to improve this. We'd love to implement deep learning models, like LSTMs, to make our time-series forecasting even more accurate. Transitioning from our software simulator to a full hardware rollout with physical ESP32 boards in real homes is the next major step. Additionally, integrating solar power analytics for homes with roof panels, and building native mobile apps for iOS and Android, would make EcoWatt AI even more powerful and accessible for the average consumer.")

    # Save document
    doc.save('EcoWatt_AI_Research_Paper.docx')
    print("Word document created successfully.")

if __name__ == '__main__':
    main()
