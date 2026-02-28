// src/App.jsx
import { useState, useEffect } from 'react';
import Dashboard from './pages/Dashboard.jsx';
import FarmerApp from './pages/FarmerApp.jsx';
import useFloodStore from './store/useFloodStore.js';
import { getMockRiskData } from './api/floodApi.js';

// ── Alert color map ─────────────────────────────────────────
export const ALERT = {
  CRITICAL: { color:"#FF1744", bg:"rgba(255,23,68,0.12)",  label:"অতি উচ্চ ঝুঁকি" },
  HIGH:     { color:"#FF6D00", bg:"rgba(255,109,0,0.12)",  label:"উচ্চ ঝুঁকি"     },
  MODERATE: { color:"#FFD600", bg:"rgba(255,214,0,0.12)",  label:"মাঝারি ঝুঁকি"   },
  LOW:      { color:"#00E676", bg:"rgba(0,230,118,0.08)",  label:"কম ঝুঁকি"       },
};

export default function App() {
  const [screen, setScreen] = useState('dashboard'); // 'dashboard' | 'farmer'
  const { updateAllDivisions } = useFloodStore();

  // ── Load initial mock data on startup ──────────────────────
  useEffect(() => {
    const mockData = getMockRiskData();
    updateAllDivisions(mockData);

    // Refresh every 5 minutes (replace with real API in Week 2)
    const interval = setInterval(() => {
      updateAllDivisions(getMockRiskData());
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ display:'flex', flexDirection:'column', minHeight:'100vh' }}>

      {/* ── Global nav ── */}
      <nav style={{
        position:'fixed', bottom:0, left:0, right:0,
        background:'rgba(8,12,16,0.97)',
        backdropFilter:'blur(16px)',
        borderTop:'1px solid rgba(255,255,255,0.07)',
        display:'flex', zIndex:200,
      }}>
        {[
          { id:'dashboard', icon:'📡', labelEn:'Dashboard', labelBn:'ড্যাশবোর্ড' },
          { id:'farmer',    icon:'🎤', labelEn:'Voice AI',  labelBn:'কৃষি বন্ধু' },
        ].map(nav => (
          <button key={nav.id}
            onClick={() => setScreen(nav.id)}
            style={{
              flex:1, background:'none', border:'none', cursor:'pointer',
              padding:'10px 0 14px',
              display:'flex', flexDirection:'column', alignItems:'center', gap:3,
              borderTop: screen===nav.id ? '2px solid #4FC3F7' : '2px solid transparent',
              transition:'all 0.2s',
            }}
          >
            <span style={{ fontSize:20 }}>{nav.icon}</span>
            <span style={{
              fontSize:10, fontWeight:700, letterSpacing:1,
              color: screen===nav.id ? '#4FC3F7' : 'rgba(255,255,255,0.35)',
              fontFamily:"'Syne', sans-serif",
            }}>
              {nav.labelBn}
            </span>
          </button>
        ))}
      </nav>

      {/* ── Pages ── */}
      <div style={{ flex:1, paddingBottom:64 }}>
        {screen === 'dashboard' && <Dashboard setScreen={setScreen} />}
        {screen === 'farmer'    && <FarmerApp />}
      </div>
    </div>
  );
}