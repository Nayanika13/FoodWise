# 🌿 FoodWise — Smart Food Waste Prevention & Redistribution Platform

FoodWise is a technology-driven food waste prevention and surplus redistribution platform that connects food providers, retailers and NGOs to reduce food waste and improve food accessibility.

The platform enables institutions to publish surplus food, helps NGOs discover and reserve available donations, and supports safe collection and tracking. It also provides AI-powered demand forecasting and impact analytics.

## 🎯 Problem Statement

Large quantities of edible food are wasted by hostels, restaurants, canteens, supermarkets and catering institutions, while many communities face food insecurity.

FoodWise addresses this gap by creating a digital redistribution ecosystem that makes surplus food easier to discover, reserve, collect and track.

## 💡 Solution

FoodWise provides a centralized platform where:

- Food providers publish surplus meals.
- Retailers manage inventory and identify near-expiry products.
- NGOs discover and reserve available food.
- Providers coordinate food handover.
- NGOs confirm received quantities.
- Administrators monitor platform activity and food recovery impact.

## ✨ Key Features

### 1. Provider Management
- Institution registration and authentication.
- Provider dashboard.
- Meal record management.
- Surplus food listing creation and management.
- Food safety declarations.
- Handover readiness updates.

### 2. Retail Inventory Management
- Retailer registration and authentication.
- Inventory management.
- Product expiry tracking.
- Near-expiry inventory identification.
- Surplus inventory redistribution listings.

### 3. AI-Powered Forecasting
- Historical food consumption analysis.
- Average-based demand forecasting.
- Per-capita meal demand prediction.
- Suggested preparation quantities.
- Expected surplus estimation.
- Forecast history and performance monitoring.

### 4. NGO Marketplace and Redistribution
- NGO registration and authentication.
- Marketplace for available surplus food.
- Food listing discovery and reservation.
- Claim management.
- Collection tracking.
- Receipt confirmation with recovered quantities.

### 5. Food Safety and Collection
- Expiry type tracking.
- Storage condition information.
- Pickup deadlines.
- Food handling details.
- Provider safety declarations.
- Handover and receipt confirmation.

### 6. Admin Dashboard and Analytics
- User management.
- Account status management.
- Platform monitoring.
- Impact analytics.
- Forecast performance monitoring.
- Audit logs.

## 🔄 How FoodWise Works

1. A provider or retailer publishes available surplus food.
2. The platform makes the listing available to NGOs.
3. An NGO discovers and reserves the listing.
4. The provider marks the food ready for handover.
5. The NGO collects the food and confirms receipt.
6. The platform records the recovered quantity.
7. Administrators monitor redistribution activity and impact.

## 🏗️ System Architecture

```text
                 FOODWISE PLATFORM
                        |
          +-------------+-------------+
          |                           |
     React Frontend              User Interface
          |
     Express Backend
          |
     +----+----------+
     |               |
 MongoDB Atlas    FastAPI AI Service
     |               |
 User Data       Demand Forecasting
 Listings        Per-Capita Prediction
 Inventory       Historical Analysis
 Meal Records
 Audit Logs
```

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| AI Service | Python, FastAPI, Uvicorn |
| Authentication | JWT, bcryptjs |
| API Communication | REST APIs |
| Version Control | Git, GitHub |
| Deployment | Render |

## 🚀 Live Deployment

- **Live Application:** [Add your deployed frontend URL]
- **Backend API:** [Add your deployed backend URL]
- **AI Service:** [Add your deployed AI service URL]
- **GitHub Repository:** https://github.com/Nayanika13/FoodWise

Health endpoints:

- Backend: `/api/health`
- Backend AI integration: `/api/ai/health`
- AI service: `/health`

## 💻 Local Installation and Setup

### Prerequisites

- Node.js and npm
- Python 3
- MongoDB connection
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Nayanika13/FoodWise.git
cd FoodWise
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

Configure your backend environment variables in `backend/.env`. Refer to the environment configuration used by the project. Never commit secrets.

### 3. Start the backend

```bash
node server.js
```

### 4. Install AI service dependencies

Open another terminal:

```bash
cd ai-service
python -m venv .venv
```

Activate the virtual environment on Windows:

```cmd
.venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 5. Start the AI service

```bash
uvicorn main:app --host 127.0.0.1 --port 8000
```

### 6. Install frontend dependencies

Open another terminal:

```bash
cd frontend
npm install
```

Configure `VITE_API_URL` to point to your backend URL. For local development, the frontend defaults to `http://localhost:5000`.

### 7. Start the frontend

```bash
npm run dev
```

Open the local development URL displayed by Vite in your browser.

## 🧪 Testing and Verification

The deployed application has been manually tested for:

- Admin authentication and dashboard access.
- Provider registration and login.
- Retailer registration and login.
- NGO registration and login.
- Surplus listing creation.
- NGO marketplace and reservation.
- Provider handover readiness.
- NGO receipt confirmation.
- Recovered food quantity tracking.
- Retail inventory and expiry tracking.
- AI historical-average forecasting.
- Admin impact analytics and audit logs.
- Backend, database and AI service connectivity.

## 🌍 Social Impact

FoodWise aims to:

- Reduce avoidable food waste.
- Improve access to surplus food.
- Connect food donors with NGOs.
- Encourage responsible inventory management.
- Support data-driven food preparation.
- Make food redistribution more transparent and measurable.

## 🔮 Future Scope

- Advanced machine-learning demand forecasting.
- Improved food donation matching and recommendations.
- Persistent cloud-based image storage.
- Real-time notifications.
- Geolocation-based NGO and provider matching.
- Expanded food recovery and sustainability analytics.

## 👩‍💻 Project Information

**Project:** FoodWise  
**Category:** Social Impact / AI / Sustainability  
**Development:** Solo Developer  
**Repository:** https://github.com/Nayanika13/FoodWise

---

*FoodWise — Turning Food Surplus into Community Support. 🌿*