"""
FloodIQ Backend — FastAPI
Week 1: Health check + mock prediction endpoint
Week 2: Real weather data
Week 3: Real ML model
"""
import os, json, random
from datetime import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="FloodIQ API", version="0.1.0", description="Flood Intelligence Engine — Bangladesh")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Bangladesh divisions metadata ──────────────────────────
DIVISIONS = {
    "sylhet":     {"nameBn":"সিলেট",     "lat":24.89, "lon":91.87, "base_risk":0.82},
    "mymensingh": {"nameBn":"ময়মনসিংহ", "lat":24.74, "lon":90.40, "base_risk":0.71},
    "rangpur":    {"nameBn":"রংপুর",     "lat":25.74, "lon":89.25, "base_risk":0.60},
    "rajshahi":   {"nameBn":"রাজশাহী",   "lat":24.37, "lon":88.60, "base_risk":0.45},
    "dhaka":      {"nameBn":"ঢাকা",      "lat":23.81, "lon":90.41, "base_risk":0.58},
    "khulna":     {"nameBn":"খুলনা",     "lat":22.80, "lon":89.55, "base_risk":0.65},
    "barishal":   {"nameBn":"বরিশাল",    "lat":22.70, "lon":90.37, "base_risk":0.74},
    "chattogram": {"nameBn":"চট্টগ্রাম", "lat":22.33, "lon":91.83, "base_risk":0.55},
}

def prob_to_alert(prob):
    if prob >= 0.75: return "CRITICAL"
    if prob >= 0.55: return "HIGH"
    if prob >= 0.35: return "MODERATE"
    return "LOW"


# ════════════════════════════════════════════════
# HEALTH CHECK
# ════════════════════════════════════════════════
@app.get("/health")
def health():
    return {
        "status": "online",
        "service": "FloodIQ API",
        "version": "0.1.0",
        "timestamp": datetime.utcnow().isoformat(),
        "ml_model": "mock (real model: Week 3)",
        "data_sources": "mock (real data: Week 2)",
    }


# ════════════════════════════════════════════════
# FLOOD RISK MAP — all divisions
# GET /api/risk-map
# ════════════════════════════════════════════════
@app.get("/api/risk-map")
def risk_map():
    """
    Returns current flood probability for all 8 divisions.
    Week 1: returns simulated values based on base risk.
    Week 3: replace with real ML model inference.
    """
    results = []
    for div_id, meta in DIVISIONS.items():
        # Simulate: add random noise around base risk
        # TODO Week 3: replace with model.predict(feature_vector)
        noise = random.gauss(0, 0.08)
        prob = max(0.05, min(0.98, meta["base_risk"] + noise))
        alert = prob_to_alert(prob)
        hours = random.randint(6, 72) if alert != "LOW" else None

        results.append({
            "id":        div_id,
            "name":      div_id.capitalize(),
            "nameBn":    meta["nameBn"],
            "lat":       meta["lat"],
            "lon":       meta["lon"],
            "flood_prob": round(prob, 4),
            "alert":     alert,
            "hours":     hours,
            "rain_7d":   round(random.uniform(20, 150), 1),  # TODO Week 2: real rainfall
            "updated":   datetime.utcnow().isoformat(),
        })

    return {"divisions": sorted(results, key=lambda x: x["flood_prob"], reverse=True)}


# ════════════════════════════════════════════════
# PREDICT — single prediction from feature vector
# POST /api/predict
# ════════════════════════════════════════════════
class PredictRequest(BaseModel):
    division_id: str
    rain_7d_mm: float = 50.0
    sm_surface: float = 0.5
    elevation_m: float = 5.0
    danger_level: int = 1
    sar_vv_db: float = -12.0

@app.post("/api/predict")
def predict(req: PredictRequest):
    """
    Week 1: Heuristic prediction from key inputs.
    Week 3: Replace with loaded sklearn model.
    """
    meta = DIVISIONS.get(req.division_id)
    if not meta:
        raise HTTPException(404, f"Division '{req.division_id}' not found")

    # Heuristic score (Week 3: replace with model.predict_proba())
    score = (
        meta["base_risk"] * 0.3
        + (req.rain_7d_mm / 200) * 0.3
        + req.sm_surface * 0.2
        + (req.danger_level / 3) * 0.2
        - (req.elevation_m / 50) * 0.1
    )
    prob = max(0.05, min(0.97, score + random.gauss(0, 0.04)))
    alert = prob_to_alert(prob)

    return {
        "division_id": req.division_id,
        "flood_prob":  round(prob, 4),
        "alert":       alert,
        "hours":       random.randint(6, 48) if alert != "LOW" else None,
        "confidence":  "low — heuristic model (upgrade to ML in Week 3)",
        "timestamp":   datetime.utcnow().isoformat(),
    }


# ════════════════════════════════════════════════
# CROP ADVISORY
# GET /api/advisory/:division_id
# ════════════════════════════════════════════════
ADVISORY_TEMPLATES = {
    "CRITICAL": {
        "Boro rice": "জরুরি: আগামীকালের মধ্যে বন্যা আসছে। অবিলম্বে ধান কাটুন ও শস্য উঁচুতে সংরক্ষণ করুন।",
        "Vegetables": "জরুরি: সব পাকা সবজি সংগ্রহ করুন। চারা উঁচু স্থানে সরিয়ে নিন।",
        "Fish": "জরুরি: সম্ভব হলে মাছ এখনই বিক্রি করুন। পুকুর পাড় উঁচু করুন।",
        "default": "জরুরি সতর্কতা: ফসল বাঁচানোর চেষ্টা করুন এবং নিরাপদ আশ্রয়ে যান।",
    },
    "HIGH": {
        "Boro rice": "বন্যার আগাম সতর্কতা। ধান কাটার প্রস্তুতি নিন যদি ৮০% পরিপক্ব হয়।",
        "Vegetables": "পাকা সবজি এখনই তুলে ফেলুন। বাজারে পাঠানোর ব্যবস্থা করুন।",
        "default": "বন্যা প্রস্তুতি নিন। ফসল ও গবাদি পশু নিরাপদ স্থানে সরিয়ে নিন।",
    },
    "MODERATE": {
        "default": "বন্যার সম্ভাবনা আছে। স্থানীয় কৃষি কর্মকর্তার সাথে যোগাযোগ করুন।",
    },
}

DIVISION_CROPS = {
    "sylhet":     ["Boro rice", "Aus rice", "Fish"],
    "mymensingh": ["Aman rice", "Jute", "Vegetables"],
    "rangpur":    ["Boro rice", "Maize", "Tobacco"],
    "rajshahi":   ["Wheat", "Mango", "Potato"],
    "dhaka":      ["Boro rice", "Vegetables", "Mustard"],
    "khulna":     ["Shrimp", "Paddy", "Coconut"],
    "barishal":   ["Aman rice", "Banana", "Betel leaf"],
    "chattogram": ["Hill rice", "Rubber", "Banana"],
}

@app.get("/api/advisory/{division_id}")
def get_advisory(division_id: str):
    meta = DIVISIONS.get(division_id)
    if not meta:
        raise HTTPException(404, f"Division '{division_id}' not found")

    # Get current risk
    noise = random.gauss(0, 0.06)
    prob = max(0.05, min(0.98, meta["base_risk"] + noise))
    alert = prob_to_alert(prob)
    crops = DIVISION_CROPS.get(division_id, ["Rice"])

    advisories = []
    for crop in crops:
        templates = ADVISORY_TEMPLATES.get(alert, {})
        message = templates.get(crop) or templates.get("default") or "স্থানীয় কৃষি অফিসে যোগাযোগ করুন।"
        advisories.append({
            "crop": crop,
            "alert": alert,
            "flood_prob": round(prob, 4),
            "message_bn": message,
            "hours": random.randint(6, 48) if alert != "LOW" else None,
        })

    return {
        "division_id": division_id,
        "nameBn": meta["nameBn"],
        "alert": alert,
        "advisories": advisories,
        "timestamp": datetime.utcnow().isoformat(),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)