"""
FraudWatch ML Service - Random Forest Fraud Detection API
Run with: uvicorn main:app --port 8000 --reload
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import joblib
import numpy as np
import os

app = FastAPI(title="FraudWatch ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8081", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Chargement du modèle ──────────────────────────────────────────────────────
MODEL_PATH = os.getenv("MODEL_PATH", "random_forest_fraud.pkl")
model = None

# ── Encodages catégoriels ─────────────────────────────────────────────────────
CATEGORICAL_MAPS = {
    "transaction_amount_bin":       {"low": 1, "medium": 2, "high": 0, "very_high": 3},
    "merchant_category":            {"crypto_giftcard": 0, "electronics": 1, "grocery": 2,
                                     "healthcare": 3, "luxury": 4, "restaurant": 5,
                                     "retail": 6, "travel": 7, "utility": 8},
    "merchant_risk_score":          {"low_risk": 1, "medium_risk": 2, "high_risk": 0, "very_high_risk": 3},
    "merchant_category_vs_history": {"frequent_category": 0, "never_before_category": 1,
                                     "no_history": 2, "occasional_category": 3, "rare_category": 4},
    "geo_velocity_bin":             {"normal": 2, "fast": 0, "impossible": 1},
    "geo_distance_bin":             {"same_location": 1, "short": 2, "long": 0},
    "merchant_location":            {"home_city": 1, "same_country": 3,
                                     "neighboring_country": 2, "foreign_far": 0},
    "ip_address_type":              {"residential": 0, "vpn": 1, "tor": 2, "datacenter": 3},
    "network_carrier_type":         {"mobile": 0, "wifi": 1, "unknown": 2},
    "cvv_match_status":             {"match": 0, "no_match": 1, "not_provided": 2},
    "three_ds_auth_result":         {"success": 0, "failed": 1, "not_used": 2},
    "card_present_cnp":             {"card_present": 0, "cnp": 1},
    "order_shipping_speed":         {"standard": 0, "express": 1, "overnight": 2, "digital": 3},
    "customer_type":                {"customer_based": 0, "global": 1},
}

THRESHOLD = 0.5961001407628804

FEATURE_NAMES = [
    "transaction_amount", "transaction_amount_bin", "avg_amount_deviation_sigma",
    "merchant_category", "merchant_risk_score", "merchant_category_vs_history",
    "geo_velocity_kmh", "geo_velocity_bin", "geo_distance_km", "geo_distance_bin",
    "merchant_location", "country_consistency", "ip_address_type",
    "device_fingerprint_match", "session_duration_sec", "session_duration_bin",
    "network_carrier_type", "cards_on_device_30d", "cvv_match_status",
    "three_ds_auth_result", "tokenization_used", "failed_attempts_before_success",
    "transaction_velocity_1h", "time_of_transaction", "account_credential_change_recency",
    "card_present_cnp", "order_shipping_speed", "account_age_days",
    "chargeback_history_count", "customer_id", "customer_type",
]

# Cache importances globales
_global_importances: list[dict] = []

def _compute_global_importances():
    global _global_importances
    if model is None or not hasattr(model, 'feature_importances_'):
        return
    importances = model.feature_importances_
    pairs = sorted(zip(FEATURE_NAMES, importances), key=lambda x: x[1], reverse=True)
    _global_importances = [
        {"feature": name, "importance": round(float(imp), 4)}
        for name, imp in pairs[:10]
    ]

# ── Schémas Pydantic ──────────────────────────────────────────────────────────

class PredictRequest(BaseModel):
    transaction_amount: float
    transaction_amount_bin: str
    avg_amount_deviation_sigma: float
    merchant_category: str
    merchant_risk_score: str
    merchant_category_vs_history: str
    geo_velocity_kmh: float
    geo_velocity_bin: str
    geo_distance_km: float
    geo_distance_bin: str
    merchant_location: str
    country_consistency: float
    ip_address_type: str
    device_fingerprint_match: int
    session_duration_sec: float
    session_duration_bin: float
    network_carrier_type: str
    cards_on_device_30d: int
    cvv_match_status: str
    three_ds_auth_result: str
    tokenization_used: int
    failed_attempts_before_success: int
    transaction_velocity_1h: int
    time_of_transaction: float
    account_credential_change_recency: float
    card_present_cnp: str
    order_shipping_speed: str
    account_age_days: int
    chargeback_history_count: int
    customer_id: Optional[float] = None
    customer_type: str = "customer_based"


class PredictResponse(BaseModel):
    is_fraud: int
    fraud_probability: float
    threshold: float
    model_loaded: bool
    feature_importance: list[dict] = []


# ── Startup ───────────────────────────────────────────────────────────────────

@app.on_event("startup")
def load_model():
    global model
    if os.path.exists(MODEL_PATH):
        model = joblib.load(MODEL_PATH)
        print(f"✅ Modèle chargé depuis {MODEL_PATH}")
        _compute_global_importances()
    else:
        print(f"⚠️  Fichier modèle introuvable : {MODEL_PATH}")
        print("   Mode mock activé (prédictions aléatoires)")

# ── Helpers ───────────────────────────────────────────────────────────────────

def encode(value: str, field: str) -> int:
    return CATEGORICAL_MAPS.get(field, {}).get(value, 0)

def build_feature_vector(req: PredictRequest) -> np.ndarray:
    return np.array([[
        req.transaction_amount,
        encode(req.transaction_amount_bin,        "transaction_amount_bin"),
        req.avg_amount_deviation_sigma,
        encode(req.merchant_category,             "merchant_category"),
        encode(req.merchant_risk_score,           "merchant_risk_score"),
        encode(req.merchant_category_vs_history,  "merchant_category_vs_history"),
        req.geo_velocity_kmh,
        encode(req.geo_velocity_bin,              "geo_velocity_bin"),
        req.geo_distance_km,
        encode(req.geo_distance_bin,              "geo_distance_bin"),
        encode(req.merchant_location,             "merchant_location"),
        req.country_consistency,
        encode(req.ip_address_type,               "ip_address_type"),
        req.device_fingerprint_match,
        req.session_duration_sec,
        req.session_duration_bin,
        encode(req.network_carrier_type,          "network_carrier_type"),
        req.cards_on_device_30d,
        encode(req.cvv_match_status,              "cvv_match_status"),
        encode(req.three_ds_auth_result,          "three_ds_auth_result"),
        req.tokenization_used,
        req.failed_attempts_before_success,
        req.transaction_velocity_1h,
        req.time_of_transaction,
        req.account_credential_change_recency,
        encode(req.card_present_cnp,              "card_present_cnp"),
        encode(req.order_shipping_speed,          "order_shipping_speed"),
        req.account_age_days,
        req.chargeback_history_count,
        req.customer_id if req.customer_id is not None else 0.0,
        encode(req.customer_type,                 "customer_type"),
    ]])

# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": model is not None}


@app.get("/feature-importance")
def feature_importance_global():
    """Importances globales du modèle (top-10, calculées une fois au démarrage)."""
    return {"features": _global_importances, "model_loaded": model is not None}


@app.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    if model is None:
        import random
        prob = random.uniform(0.0, 1.0)
        return PredictResponse(
            is_fraud=1 if prob >= THRESHOLD else 0,
            fraud_probability=round(prob, 4),
            threshold=THRESHOLD,
            model_loaded=False,
            feature_importance=[],
        )

    features = build_feature_vector(req)
    prob = float(model.predict_proba(features)[0][1])
    prediction = 1 if prob >= THRESHOLD else 0

    # Top-5 features par importance globale du modèle
    top5 = []
    if _global_importances and hasattr(model, 'feature_importances_'):
        feature_values = features[0].tolist()
        weighted = []
        for i, name in enumerate(FEATURE_NAMES):
            if i < len(feature_values):
                imp = float(model.feature_importances_[i])
                weighted.append({
                    "feature": name,
                    "importance": round(imp, 4),
                    "value": round(float(feature_values[i]), 4),
                })
        top5 = sorted(weighted, key=lambda x: x["importance"], reverse=True)[:5]

    return PredictResponse(
        is_fraud=prediction,
        fraud_probability=round(prob, 4),
        threshold=THRESHOLD,
        model_loaded=True,
        feature_importance=top5,
    )


@app.post("/predict/batch")
def predict_batch(requests: list[PredictRequest]):
    if not requests:
        return []
    if model is None:
        import random
        return [
            {"is_fraud": 1 if random.random() >= THRESHOLD else 0,
             "fraud_probability": round(random.random(), 4),
             "model_loaded": False}
            for _ in requests
        ]
    features = np.vstack([build_feature_vector(r) for r in requests])
    probs = model.predict_proba(features)[:, 1]
    return [
        {"is_fraud": 1 if float(p) >= THRESHOLD else 0,
         "fraud_probability": round(float(p), 4),
         "model_loaded": True}
        for p in probs
    ]
