// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import useFloodStore from '../store/useFloodStore.js';
import { ALERT } from '../app.jsx';

const FORECAST = [
  { d:"আজ",  p:0.88 }, { d:"আগামীকাল",p:0.91 }, { d:"+2d",p:0.93 },
  { d:"+3d",p:0.85 }, { d:"+4d",p:0.72 }, { d:"+5d",p:0.55 }, { d:"+6d",p:0.40 },
];

function LiveTime() {
  const [t, setT] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setT(new Date()), 1000); return () => clearInterval(i); }, []);
  return <span style={{ fontFamily:'monospace', fontSize:12, color:'#4FC3F7', letterSpacing:2 }}>
    {t.toLocaleString('bn-BD', { hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false })}
  </span>;
}

export default function Dashboard() {
  const { divisions, selectedDivision, setSelectedDivision, lastUpdated } = useFloodStore();
  const [sortBy, setSortBy] = useState('prob'); // prob | alpha

  const sorted = [...divisions].sort((a,b) =>
    sortBy === 'prob' ? b.flood_prob - a.flood_prob : a.name.localeCompare(b.name)
  );
  const active = selectedDivision || sorted[0];
  const critCount = divisions.filter(d => d.alert === 'CRITICAL').length;

  return (
    <div style={{ background:'#080c10', minHeight:'100vh', paddingBottom:70 }}>

      {/* ── Header ── */}
      <div style={{
        background:'rgba(8,12,16,0.98)', backdropFilter:'blur(12px)',
        borderBottom:'1px solid rgba(255,255,255,0.07)',
        padding:'14px 16px', display:'flex', alignItems:'center', gap:12,
        position:'sticky', top:0, zIndex:100,
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <span style={{ fontSize:20 }}>🛰️</span>
          <div>
            <div style={{ fontSize:15, fontWeight:800, color:'#E0F7FA', letterSpacing:1, fontFamily:"'Syne',sans-serif" }}>
              FloodIQ
            </div>
            <div style={{ fontSize:9, color:'rgba(79,195,247,0.5)', letterSpacing:3, marginTop:-1 }}>
              বন্যা সতর্কতা ব্যবস্থা
            </div>
          </div>
        </div>

        {critCount > 0 && (
          <div style={{
            background:'rgba(255,23,68,0.12)', border:'1px solid rgba(255,23,68,0.3)',
            borderRadius:6, padding:'4px 12px', fontSize:11, color:'#FF1744',
            fontWeight:700, letterSpacing:1, animation:'pulse 2s infinite',
            fontFamily:"'Syne',sans-serif",
          }}>
            ⚠ {critCount} CRITICAL
          </div>
        )}

        <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:8 }}>
          <div style={{
            width:6, height:6, borderRadius:'50%', background:'#00E676',
            boxShadow:'0 0 8px #00E676', animation:'pulse 1.5s infinite',
          }}/>
          <LiveTime/>
        </div>
      </div>

      <div style={{ padding:'16px' }}>

        {/* ── KPI row ── */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10, marginBottom:16 }}>
          {[
            { icon:'🚨', val:critCount, label:'Critical Alerts',   color:'#FF1744' },
            { icon:'🌧', val: divisions.length > 0
                ? Math.round(divisions.reduce((s,d) => s + d.rain_7d, 0) / divisions.length) + ' mm'
                : '—',                                              label:'Avg 7d Rainfall', color:'#4FC3F7' },
            { icon:'🌾', val:'24', label:'Advisories Active',       color:'#FFD600' },
          ].map(k => (
            <div key={k.label} style={{
              background:'rgba(255,255,255,0.03)',
              border:`1px solid ${k.color}22`,
              borderRadius:10, padding:'12px',
              borderTop:`2px solid ${k.color}`,
            }}>
              <div style={{ fontSize:18, marginBottom:4 }}>{k.icon}</div>
              <div style={{ fontSize:24, fontWeight:800, color:k.color, fontFamily:'monospace', lineHeight:1 }}>{k.val}</div>
              <div style={{ fontSize:10, color:'rgba(255,255,255,0.3)', marginTop:4, lineHeight:1.3, fontFamily:"'Hind Siliguri',sans-serif" }}>{k.label}</div>
            </div>
          ))}
        </div>

        {/* ── Division list ── */}
        <div style={{
          background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.07)',
          borderRadius:12, marginBottom:14, overflow:'hidden',
        }}>
          <div style={{
            padding:'12px 14px', borderBottom:'1px solid rgba(255,255,255,0.06)',
            display:'flex', alignItems:'center', justifyContent:'space-between',
          }}>
            <span style={{ fontSize:11, letterSpacing:2, color:'rgba(79,195,247,0.7)', fontWeight:700, fontFamily:"'Syne',sans-serif" }}>
              বিভাগ-ভিত্তিক বন্যা ঝুঁকি
            </span>
            <button onClick={() => setSortBy(s => s==='prob'?'alpha':'prob')} style={{
              background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)',
              borderRadius:6, padding:'3px 10px', color:'rgba(255,255,255,0.4)',
              fontSize:10, cursor:'pointer', fontFamily:"'Syne',sans-serif", letterSpacing:1,
            }}>
              SORT: {sortBy === 'prob' ? 'RISK ↓' : 'A–Z'}
            </button>
          </div>

          {sorted.map((div, i) => {
            const a = ALERT[div.alert] || ALERT.LOW;
            const isSelected = active?.id === div.id;
            return (
              <div key={div.id}
                onClick={() => setSelectedDivision(div)}
                style={{
                  padding:'12px 14px', cursor:'pointer',
                  background: isSelected ? `${a.color}0d` : 'transparent',
                  borderLeft: isSelected ? `3px solid ${a.color}` : '3px solid transparent',
                  borderBottom: i < sorted.length-1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                  display:'flex', alignItems:'center', gap:12, transition:'all 0.2s',
                }}
              >
                <div style={{ flex:1 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                    <span style={{ fontSize:14, fontWeight:700, color:'#E0F7FA', fontFamily:"'Hind Siliguri',sans-serif" }}>
                      {div.nameBn}
                    </span>
                    <span style={{ fontSize:9, color:'rgba(255,255,255,0.3)' }}>{div.name}</span>
                    {div.hours && (
                      <span style={{
                        fontSize:9, padding:'1px 7px', borderRadius:10,
                        background:`${a.color}22`, color:a.color, fontWeight:700,
                      }}>
                        T-{div.hours}h
                      </span>
                    )}
                  </div>
                  <div style={{ height:3, background:'rgba(255,255,255,0.06)', borderRadius:2, width:'100%' }}>
                    <div style={{
                      height:'100%', width:`${div.flood_prob*100}%`,
                      background:`linear-gradient(90deg, ${a.color}88, ${a.color})`,
                      borderRadius:2, transition:'width 0.6s ease',
                    }}/>
                  </div>
                </div>
                <div style={{ textAlign:'right', flexShrink:0 }}>
                  <div style={{ fontSize:18, fontWeight:800, color:a.color, fontFamily:'monospace', lineHeight:1 }}>
                    {Math.round(div.flood_prob*100)}%
                  </div>
                  <div style={{ fontSize:9, color:'rgba(255,255,255,0.3)', marginTop:2 }}>
                    {div.rain_7d > 0 ? `${div.rain_7d}mm` : '—'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Selected division detail ── */}
        {active && (
          <div style={{
            background:'rgba(255,255,255,0.02)',
            border:`1px solid ${(ALERT[active.alert]?.color || '#4FC3F7')}33`,
            borderRadius:12, overflow:'hidden', marginBottom:14,
            animation:'fadeIn 0.3s ease',
          }}>
            <div style={{
              padding:'14px', borderBottom:`1px solid ${(ALERT[active.alert]?.color || '#4FC3F7')}22`,
              background:`${(ALERT[active.alert]?.color || '#4FC3F7')}08`,
            }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <div>
                  <div style={{ fontSize:9, letterSpacing:3, color:'rgba(255,255,255,0.3)', fontWeight:700, fontFamily:"'Syne',sans-serif" }}>
                    SELECTED DIVISION
                  </div>
                  <div style={{ fontSize:22, fontWeight:800, color:'#E0F7FA', fontFamily:"'Hind Siliguri',sans-serif" }}>
                    {active.nameBn} <span style={{ fontSize:13, color:'rgba(255,255,255,0.4)' }}>({active.name})</span>
                  </div>
                </div>
                <div style={{ textAlign:'right' }}>
                  <div style={{ fontSize:32, fontWeight:800, color:ALERT[active.alert]?.color, fontFamily:'monospace' }}>
                    {Math.round(active.flood_prob*100)}%
                  </div>
                  <div style={{
                    fontSize:10, color:ALERT[active.alert]?.color,
                    background:`${ALERT[active.alert]?.color}22`,
                    padding:'2px 8px', borderRadius:10, fontWeight:700,
                    fontFamily:"'Hind Siliguri',sans-serif",
                  }}>
                    {ALERT[active.alert]?.label}
                  </div>
                </div>
              </div>
            </div>

            {/* Crops at risk */}
            <div style={{ padding:'12px 14px', borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ fontSize:9, letterSpacing:2, color:'rgba(255,255,255,0.3)', marginBottom:8, fontWeight:700, fontFamily:"'Syne',sans-serif" }}>
                ঝুঁকিতে থাকা ফসল
              </div>
              <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                {active.crops.map(c => (
                  <div key={c} style={{
                    background:'rgba(255,193,7,0.1)', border:'1px solid rgba(255,193,7,0.2)',
                    borderRadius:20, padding:'4px 12px', fontSize:12,
                    color:'#FFD54F', fontFamily:"'Hind Siliguri',sans-serif",
                  }}>
                    🌾 {c}
                  </div>
                ))}
              </div>
            </div>

            {/* 7-day forecast chart */}
            <div style={{ padding:'12px 14px' }}>
              <div style={{ fontSize:9, letterSpacing:2, color:'rgba(255,255,255,0.3)', marginBottom:8, fontWeight:700, fontFamily:"'Syne',sans-serif" }}>
                ৭ দিনের বন্যা পূর্বাভাস
              </div>
              <ResponsiveContainer width="100%" height={90}>
                <AreaChart data={FORECAST} margin={{ top:4, right:4, bottom:0, left:-20 }}>
                  <defs>
                    <linearGradient id="floodGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={ALERT[active.alert]?.color} stopOpacity={0.4}/>
                      <stop offset="95%" stopColor={ALERT[active.alert]?.color} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="p"
                    stroke={ALERT[active.alert]?.color} strokeWidth={2}
                    fill="url(#floodGrad)" dot={false}
                  />
                  <XAxis dataKey="d" tick={{ fontSize:9, fill:'rgba(255,255,255,0.3)', fontFamily:"'Hind Siliguri',sans-serif" }} axisLine={false} tickLine={false}/>
                  <YAxis domain={[0,1]} hide/>
                  <Tooltip
                    contentStyle={{ background:'#0d1520', border:'1px solid rgba(255,255,255,0.1)', fontSize:11 }}
                    formatter={v => [`${Math.round(v*100)}%`, 'বন্যার সম্ভাবনা']}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ── Last updated ── */}
        {lastUpdated && (
          <div style={{ textAlign:'center', fontSize:10, color:'rgba(255,255,255,0.2)', fontFamily:'monospace' }}>
            শেষ আপডেট: {new Date(lastUpdated).toLocaleString('bn-BD')}
          </div>
        )}
      </div>
    </div>
  );
}