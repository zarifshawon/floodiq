// src/store/useFloodStore.js
// Global state management for FloodIQ
// Uses Zustand — simple, no boilerplate

import { create } from 'zustand';

const useFloodStore = create((set, get) => ({

  // ── Division risk data ────────────────────────────────────
  divisions: [
    { id:"sylhet",     name:"Sylhet",     nameBn:"সিলেট",      lat:24.89, lon:91.87, flood_prob:0.00, alert:"LOW",  rain_7d:0, hours:null, crops:["Boro rice","Aus rice","Fish"] },
    { id:"mymensingh", name:"Mymensingh", nameBn:"ময়মনসিংহ",  lat:24.74, lon:90.40, flood_prob:0.00, alert:"LOW",  rain_7d:0, hours:null, crops:["Aman rice","Jute","Vegetables"] },
    { id:"rangpur",    name:"Rangpur",    nameBn:"রংপুর",      lat:25.74, lon:89.25, flood_prob:0.00, alert:"LOW",  rain_7d:0, hours:null, crops:["Boro rice","Maize","Tobacco"] },
    { id:"rajshahi",   name:"Rajshahi",   nameBn:"রাজশাহী",    lat:24.37, lon:88.60, flood_prob:0.00, alert:"LOW",  rain_7d:0, hours:null, crops:["Wheat","Mango","Potato"] },
    { id:"dhaka",      name:"Dhaka",      nameBn:"ঢাকা",       lat:23.81, lon:90.41, flood_prob:0.00, alert:"LOW",  rain_7d:0, hours:null, crops:["Boro rice","Vegetables","Mustard"] },
    { id:"khulna",     name:"Khulna",     nameBn:"খুলনা",      lat:22.80, lon:89.55, flood_prob:0.00, alert:"LOW",  rain_7d:0, hours:null, crops:["Shrimp","Paddy","Coconut"] },
    { id:"barishal",   name:"Barishal",   nameBn:"বরিশাল",     lat:22.70, lon:90.37, flood_prob:0.00, alert:"LOW",  rain_7d:0, hours:null, crops:["Aman rice","Banana","Betel leaf"] },
    { id:"chattogram", name:"Chattogram", nameBn:"চট্টগ্রাম",  lat:22.33, lon:91.83, flood_prob:0.00, alert:"LOW",  rain_7d:0, hours:null, crops:["Hill rice","Rubber","Banana"] },
  ],

  // ── Selected division ─────────────────────────────────────
  selectedDivision: null,
  setSelectedDivision: (div) => set({ selectedDivision: div }),

  // ── Advisories ────────────────────────────────────────────
  advisories: [],
  setAdvisories: (advisories) => set({ advisories }),

  // ── Loading / error states ────────────────────────────────
  loading: false,
  error: null,
  lastUpdated: null,

  // ── Update division risk from API ─────────────────────────
  updateDivisionRisk: (id, riskData) => set((state) => ({
    divisions: state.divisions.map(d =>
      d.id === id ? { ...d, ...riskData } : d
    ),
    lastUpdated: new Date().toISOString(),
  })),

  updateAllDivisions: (riskArray) => set((state) => ({
    divisions: state.divisions.map(d => {
      const update = riskArray.find(r => r.id === d.id || r.name === d.name);
      return update ? { ...d, ...update } : d;
    }),
    lastUpdated: new Date().toISOString(),
  })),

  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  // ── Active alerts count ───────────────────────────────────
  getAlertCount: () => {
    const { divisions } = get();
    return divisions.filter(d => d.alert !== 'LOW').length;
  },

  getCriticalCount: () => {
    const { divisions } = get();
    return divisions.filter(d => d.alert === 'CRITICAL').length;
  },
}));

export default useFloodStore;