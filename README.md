# 🏥 Pulse — Real-Time ER Triage & Patient Monitoring System

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-blue)
![Python](https://img.shields.io/badge/Python-3.12-yellow)
![FastAPI](https://img.shields.io/badge/FastAPI-green)
![Docker](https://img.shields.io/badge/Docker-blue)
![Machine Learning](https://img.shields.io/badge/Machine%20Learning-orange)

Pulse is a full-stack emergency room management simulator designed
to demonstrate real-time patient monitoring, intelligent bed allocation,
ML-based anomaly detection and emergency staff coordination.

---

## 🌐 Live Demo

🚀 [Launch Pulse Application](https://pulse-cl3y.onrender.com)

## 🔐 Demo Login Credentials

Select your preferred account from the login dropdown.

| Account | Role | Password |
|---------|------|----------|
| admin | Administrator | Mantu@123_500005 |
| doctor | Doctor | Mantu@123_500005 |
| nurse | Nurse | Mantu@123_500005 |
| senior | Senior Doctor | Mantu@123_500005|

> The application is hosted on Render's free tier.
> Please allow some time for the server to wake up after inactivity.

---

## 📸 Application Preview

### 🖥️ Live Emergency Dashboard

![Dashboard](views/board.png)

### 🩺 Patient Details & Monitoring

![Patient Details](v2/record.png)

### 🚨 Emergency Notifications

![Emergency Alerts](v2/response.png)

### 📋 Staff Coordination

![Staff Tasks](v2/tasks.png)

### 📊 Analytics Dashboard

![Analytics](views/analytics.png)

---

## ✨ Key Features

- Real-time patient vital monitoring
- Heart rate, blood pressure and oxygen tracking
- Intelligent priority-based bed allocation
- ML-based anomaly detection
- Role-based authentication
- Emergency doctor and nurse notifications
- Patient admission and discharge management
- Automatic five-minute alert escalation
- Lab follow-up and transfer coordination
- Emergency simulation
- Bed maintenance management
- Interactive analytics dashboard
- Responsive dark-themed interface

---

## 🛠️ Technology Stack

| Category | Technologies |
|----------|--------------|
| Frontend | Next.js, React, TypeScript, CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| Cache | Redis |
| Background Tasks | Celery |
| Machine Learning | Scikit-learn, NumPy |
| Real-Time Communication | WebSockets, HTTP Polling |
| Containerization | Docker, Docker Compose |
| Deployment | Render |
| Version Control | Git, GitHub |

---

## 👨‍⚕️ Role-Based Access

| Feature | Admin | Doctor | Nurse | Senior |
|---------|-------|--------|-------|--------|
| View Dashboard | ✅ | ✅ | ✅ | ✅ |
| Monitor Patients | ✅ | ✅ | ✅ | ✅ |
| Admit Patients | ✅ | ✅ | ✅ | ✅ |
| Discharge Patients | ✅ | ✅ | ❌ | ✅ |
| Manage Bed Maintenance | ✅ | ❌ | ❌ | ❌ |
| Request Emergency Assistance | ✅ | ❌ | ❌ | ❌ |
| Receive Escalated Staff Calls | ❌ | ❌ | ❌ | ✅ |
| View Analytics | ✅ | ✅ | ✅ | ✅ |

---

## 🤖 Machine Learning

Pulse uses the Isolation Forest algorithm to identify unusual
patterns in simulated patient vital signs.

### Monitored Parameters

- Heart Rate (BPM)
- Blood Oxygen Saturation (SpO₂)
- Systolic Blood Pressure

The system generates anomaly scores and alerts to demonstrate
how machine learning can support monitoring workflows.

---

## 🚨 Emergency Response Workflow

```mermaid
flowchart TD
    A[Patient Monitoring] --> B[Abnormal Vital Signs]
    B --> C[Generate Emergency Alert]
    C --> D[Notify Doctor]
    C --> E[Notify Nurse]
    D --> F[Track Staff Response]
    E --> F
    F --> G{Acknowledged?}
    G -->|Yes| H[Complete Task]
    G -->|No after 5 minutes| I[Escalate to Senior Doctor]
```

---

## 🎯 Project Objectives

- Demonstrate solutions to emergency room coordination problems.
- Improve visibility of simulated patient conditions.
- Reduce delays in staff communication.
- Demonstrate intelligent hospital resource allocation.
- Integrate machine learning with full-stack development.

---

## ⚙️ Run Locally

### Clone Repository

```bash
git clone https://github.com/MAHANTESHSKANDE/pulse.git
cd pulse
```

### Generate Environment Variables

```powershell
.\setup.ps1
```

### Start Application

```bash
docker compose up -d --build
```

### Access Application

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- API Documentation: http://localhost:8000/docs

---

## ☁️ Deployment

The portfolio version runs on a single Render web service
using temporary in-memory storage.

The local Docker version supports PostgreSQL, Redis,
Celery and WebSocket communication.

---

## 🔮 Future Enhancements

- Ambulance tracking
- Digital shift handover
- Hospital equipment management
- Electronic health records integration
- Advanced predictive analytics
- Individual staff accounts

---

## 👨‍💻 Developer

**Mahantesh S Kande**

- GitHub: [MAHANTESHSKANDE](https://github.com/MAHANTESHSKANDE)

---

## ⚠️ Disclaimer

This project is developed for educational and portfolio purposes.
All patient information and vital signs are fictional.
It is not intended for actual medical diagnosis or clinical use.

---

⭐ If you find this project interesting, consider starring the repository!
