# FraudWatch — Banking Transaction Fraud Detection System

A full-stack application for real-time monitoring and detection of fraudulent banking transactions.  
Built with **Spring Boot** (backend), **React + TypeScript** (frontend) and a **FastAPI** machine-learning service (Random Forest) for fraud prediction.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Backend Setup](#backend-setup)
  - [Frontend Setup](#frontend-setup)
- [Configuration](#configuration)
- [Features](#features)
- [API Endpoints](#api-endpoints)
- [Screenshots](#screenshots)
- [License](#license)

---

## Overview

FraudWatch is a banking transaction monitoring system that analyses transactions in real time, flags suspicious activity, and provides a rich dashboard for fraud analysts. When the `transactions` collection is empty (or MongoDB is not running), the backend switches to a **demo mode** with generated data so you can explore the UI immediately.

---

## Tech Stack

### Backend
| Technology | Version |
|---|---|
| Java | 17 |
| Spring Boot | 3.2.5 |
| Spring Data MongoDB | — |
| Spring Security | — |
| Lombok | — |
| Maven | 3.9 (provided by `mvnw`) |

### Frontend
| Technology | Version |
|---|---|
| React | 19 |
| TypeScript | 6 |
| Vite | 8 |
| Material UI (MUI) | 9 |
| Recharts | 3 |
| React Router | 7 |
| Axios | 1 |
| React Hook Form + Zod | — |

### ML service
| Technology | Version |
|---|---|
| Python | 3.10+ |
| FastAPI + Uvicorn | 0.115 / 0.30 |
| scikit-learn | 1.6.1 (pinned: the model was trained with it) |

### Database
- **MongoDB** (local or remote via URI), database `fraudwatch_bigdata`

---

## Project Structure

```
Fraud-Detection-Systeme/
├── backend/                         # Spring Boot application
│   ├── src/main/java/com/fraudwatch/backend/
│   │   ├── config/                  # CORS, Security, MongoDB, Demo data
│   │   ├── controller/              # REST controllers
│   │   ├── document/                # MongoDB documents
│   │   ├── dto/                     # Data Transfer Objects
│   │   ├── exception/               # Global exception handling
│   │   ├── mapper/                  # DTO ↔ Document mappers
│   │   ├── repository/              # MongoDB repositories
│   │   └── service/                 # Business logic
│   └── src/main/resources/
│       └── application.properties
│
├── ml-service/                      # FastAPI prediction service (Random Forest)
│   ├── main.py
│   ├── random_forest_fraud.pkl
│   └── requirements.txt
│
└── frontend/                        # React + TypeScript application
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   ├── services/
    │   └── ...
    ├── index.html
    ├── vite.config.ts
    └── package.json
```

---

## Getting Started

### Prerequisites

- **Java 17+** (Maven is provided by the `mvnw` wrapper)
- **Python 3.10+** (ML service)
- **Node.js 18+** and **npm**
- **MongoDB** running locally on port `27017`, or a remote MongoDB URI

---

### ML Service Setup

```bash
cd ml-service
pip install -r requirements.txt
python -m uvicorn main:app --port 8000
```

### Backend Setup

```bash
cd backend

# (Optional) set environment variables
export SPRING_DATA_MONGODB_URI="mongodb://localhost:27017/fraudwatch_bigdata"   # PowerShell: $env:SPRING_DATA_MONGODB_URI = "..."

# Build and run (Windows: mvnw.cmd spring-boot:run)
./mvnw spring-boot:run
```

The API will be available at **http://localhost:8081** (health check: `/api/health`).

**Demo mode:** if the `transactions` collection is empty, or MongoDB is not reachable, the backend serves generated demo data. The real dataset (5 GB CSV, 15 M rows) is **not** part of the repository. To use real data, load a `transactions` collection into `fraudwatch_bigdata` with the fields `transaction_id`, `customer_id`, `segment`, `customer_type`, `is_fraud`, `transaction_amount`, `transaction_amount_bin`, `avg_amount_deviation_sigma` and `timestamp`. Prediction history needs a running MongoDB (`prediction_history` collection).

**Loading the real data:** ask the project owner for the export file `transactions.jsonl.gz` (about 247 MB, 10.5 M transactions), then, with MongoDB running:
```bash
pip install pymongo
python scripts/import_transactions.py transactions.jsonl.gz     # add --limit 500000 for a quick test
```
Restart the backend afterwards (it remembers the "empty database" state at startup).

---

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Copy the example env file and adjust if needed
cp .env.example .env

# Start the dev server
npm run dev
```

The app will be available at **http://localhost:3000**.

---

## Configuration

### Backend — `application.properties`

| Property | Default | Description |
|---|---|---|
| `server.port` | `8081` | HTTP port |
| `SPRING_DATA_MONGODB_URI` | `mongodb://localhost:27017/fraudwatch_bigdata` | MongoDB connection URI |
| `SECURITY_PASSWORD` | `changeme` | Spring Security password for the `admin` user |
| `app.demo-mode.enabled` | `true` | Serve demo data when the `transactions` collection is empty |
| `ml.service.url` | `http://localhost:8000` | URL of the ML service |
| `app.cors.allowed-origins` | `http://localhost:3000,http://localhost:5173` | Allowed CORS origins |

### Frontend — `.env`

```env
VITE_API_BASE_URL=http://localhost:8081
```

---

## Features

- 📊 **Dashboard** — KPI summary cards (total transactions, fraud rate, flagged amounts)
- 🔍 **Transaction explorer** — paginated, filterable, sortable transaction list
- 🚨 **Fraud detection** — real-time flagging with risk scoring
- 📈 **Trend charts** — time-series fraud trend visualization (Recharts)
- 🥧 **Distribution charts** — fraud type breakdown
- 🖥️ **Monitoring** — system health and processing status
- 🔐 **Security** — Spring Security with configurable credentials
- 🤖 **Fraud prediction** — Random Forest model behind a FastAPI service, with prediction history and feature importance
- 🌱 **Demo mode** — generated data when the database is empty

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/dashboard/summary` | Global KPI summary |
| `GET` | `/api/dashboard/transaction-trends` | Fraud trend over time |
| `GET` | `/api/dashboard/fraud-distribution` | Fraud type distribution |
| `GET` | `/api/dashboard/segment-stats` | Fraud statistics per customer segment |
| `GET` | `/api/dashboard/amount-bin-stats` | Fraud statistics per amount bin |
| `GET` | `/api/ml/status` | ML service status |
| `POST` | `/api/ml/predict` | Fraud prediction for one transaction |
| `POST` | `/api/predict` | Fraud prediction, saved to the history |
| `GET` | `/api/predict/history` | Prediction history (`/history/stats` for aggregates) |
| `GET` | `/api/transactions` | Paginated transaction list (filterable) |
| `GET` | `/api/transactions/{id}` | Transaction detail |
| `GET` | `/api/monitoring/status` | System monitoring status |
| `GET` | `/api/health` | Health check |

---

## License

This project is for educational and demonstration purposes.
