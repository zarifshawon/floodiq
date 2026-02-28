// src/api/floodApi.js
// Centralized API layer for FloodIQ
// All external calls go through here — easy to swap real APIs in

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const OWM_KEY  = import.meta.env.VITE_OPENWEATHER_API_KEY || 'DEMO_KEY';

// ─── Bangladesh division coordinates ──────────────────────
const DIVISION_COORDS = {
  sylhet:     { lat: 24.89, lon: 91.87 },
  mymensingh: { lat: 24.74, lon: 90.40 },
  rangpur:    { lat: 25.74, lon: 89.25 },
  rajshahi:   { lat: 24.37, lon: 88.60 },
  dhaka:      { lat: 23.81, lon: 90.41 },
  khulna:     { lat: 22.80, lon: 89.55 },
  barishal:   { lat: 22.70, lon: 90.37 },
  chattogram: { lat: 22.33, lon: 91.83 },
};


// ════════════════════════════════════════════════════════════
// 1. OPENWEATHERMAP — Real rainfall data (free tier)
//    Replace with GPM IMERG in Phase 2
// ════════════════════════════════════════════════════════════
export async function fetchWeatherForDivision(divisionId) {
  const { lat, lon } = DIVISION_COORDS[divisionId];

  // OpenWeatherMap One Call API 3.0 (free tier: 1000 calls/day)
  const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${OWM_KEY}&units=metric`;

  const response = await fetch(url);
  if (!response.ok) throw new Error(`OWM API error: ${response.status}`);
  const data = await response.json();

  // Aggregate 7-day rainfall from 3-hourly forecasts
  const rain_7d = data.list
    .slice(0, 56) // 7 days × 8 periods
    .reduce((sum, item) => sum + (item.rain?.['3h'] || 0), 0);

  const rain_1d = data.list
    .slice(0, 8)
    .reduce((sum, item) => sum + (item.rain?.['3h'] || 0), 0);

  const currentTemp = data.list[0]?.main?.temp || 28;
  const humidity    = data.list[0]?.main?.humidity || 70;
  const condition   = data.list[0]?.weather?.[0]?.description || 'clear';

  return { rain_7d, rain_1d, currentTemp, humidity, condition, lat, lon };
}

export async function fetchWeatherAllDivisions() {
  const results = await Promise.allSettled(
    Object.keys(DIVISION_COORDS).map(id =>
      fetchWeatherForDivision(id).then(data => ({ id, ...data }))
    )
  );
  return results
    .filter(r => r.status === 'fulfilled')
    .map(r => r.value);
}


// ════════════════════════════════════════════════════════════
// 2. BACKEND FLOOD PREDICTION API
//    POST /api/predict → { flood_prob, alert_level, hours }
// ════════════════════════════════════════════════════════════
export async function getFloodPrediction(features) {
  const response = await fetch(`${BASE_URL}/api/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(features),
  });
  if (!response.ok) throw new Error(`Prediction API error: ${response.status}`);
  return response.json();
}

export async function getRiskMap() {
  const response = await fetch(`${BASE_URL}/api/risk-map`);
  if (!response.ok) throw new Error(`Risk map error: ${response.status}`);
  return response.json();
}


// ════════════════════════════════════════════════════════════
// 3. CROP ADVISORY API
//    GET /api/advisory/:division
// ════════════════════════════════════════════════════════════
export async function getCropAdvisories(divisionId) {
  const response = await fetch(`${BASE_URL}/api/advisory/${divisionId}`);
  if (!response.ok) throw new Error(`Advisory API error: ${response.status}`);
  return response.json();
}


// ════════════════════════════════════════════════════════════
// 4. BANGLA VOICE AI
//    POST /api/transcribe (audio blob → Bangla text)
//    POST /api/chat      (text → Bangla advisory)
// ════════════════════════════════════════════════════════════
export async function transcribeAudio(audioBlob) {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'recording.webm');

  const response = await fetch(`${BASE_URL}/api/transcribe`, {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) throw new Error(`STT error: ${response.status}`);
  return response.json(); // { transcript: "ধানে রোগ হয়েছে" }
}

export async function askAI(message, history = []) {
  const response = await fetch(`${BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history }),
  });
  if (!response.ok) throw new Error(`Chat API error: ${response.status}`);
  return response.json(); // { answer, tip }
}


// ════════════════════════════════════════════════════════════
// 5. MOCK DATA — Used when APIs not connected yet
//    Matches the same shape as real API responses
// ════════════════════════════════════════════════════════════
export function getMockRiskData() {
  const rng = (min, max) => Math.random() * (max - min) + min;
  return Object.entries(DIVISION_COORDS).map(([id]) => {
    const prob = rng(0.3, 0.95);
    const alert = prob >= 0.75 ? 'CRITICAL' : prob >= 0.55 ? 'HIGH' : prob >= 0.35 ? 'MODERATE' : 'LOW';
    const hours = alert !== 'LOW' ? Math.floor(rng(6, 72)) : null;
    return {
      id, flood_prob: +prob.toFixed(4), alert,
      hours, rain_7d: +rng(20, 150).toFixed(1),
    };
  });
}

export function getMockWeather(divisionId) {
  const base = { sylhet:1.0, mymensingh:0.8, rangpur:0.7, rajshahi:0.5,
                  dhaka:0.6, khulna:0.65, barishal:0.75, chattogram:0.6 };
  const f = base[divisionId] || 0.6;
  return {
    rain_7d:    +(f * 150 * Math.random()).toFixed(1),
    rain_1d:    +(f * 30  * Math.random()).toFixed(1),
    currentTemp: +(26 + Math.random() * 6).toFixed(1),
    humidity:    Math.floor(60 + f * 30),
    condition:   f > 0.7 ? 'heavy rain' : f > 0.5 ? 'moderate rain' : 'partly cloudy',
  };
}