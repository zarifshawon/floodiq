// src/pages/FarmerApp.jsx
// কৃষি বন্ধু — Bangla Voice AI for farmers
import { useState, useRef, useCallback, useEffect } from 'react';
import useFloodStore from '../store/useFloodStore.js';

// ── Mock responses until real API is connected ───────────────
const MOCK_RESPONSES = [
  { match:['ধান','rice'],  answer:'ধানে ব্লাস্ট রোগ দেখা দিলে ট্রাইসাইক্লাজল ৭৫% WP প্রতি লিটার পানিতে ০.৬ গ্রাম মিশিয়ে স্প্রে করুন। ১৪ দিন পর পর দুইবার দিন।', tip:'💡 ধান কাটার ২১ দিন আগে কোনো কীটনাশক ব্যবহার করবেন না।' },
  { match:['সার','fertilizer'], answer:'এক বিঘা জমিতে ইউরিয়া ৮ কেজি, টিএসপি ৬ কেজি এবং এমওপি ৫ কেজি দিন। জমি তৈরির সময় অর্ধেক দিন।', tip:'💡 সার দেওয়ার আগে জমিতে পর্যাপ্ত আর্দ্রতা নিশ্চিত করুন।' },
  { match:['বন্যা','flood','পানি'], answer:'বন্যার সম্ভাবনা আছে। অবিলম্বে পাকা ফসল কাটুন এবং শস্য উঁচু স্থানে সংরক্ষণ করুন। গবাদি পশু নিরাপদ জায়গায় নিয়ে যান।', tip:'💡 আপনার নিকটস্থ কৃষি কর্মকর্তার সাথে যোগাযোগ করুন।' },
  { match:['আলু','potato'], answer:'আলুতে লেইট ব্লাইট হলে ম্যানকোজেব বা রিডোমিল গোল্ড স্প্রে করুন। ৭-১০ দিন পর পর ৩ বার দিন।', tip:'💡 আক্রান্ত গাছের পাতা পুড়িয়ে ফেলুন।' },
  { match:['পোকা','insect','pest'], answer:'ধানের মাজরা পোকার আক্রমণে কার্বোফুরান ৩জি প্রতি হেক্টরে ১৫-২০ কেজি প্রয়োগ করুন। আলোক ফাঁদ ব্যবহার করা যায়।', tip:'💡 সকালে বা সন্ধ্যায় স্প্রে করলে বেশি কার্যকর হয়।' },
];

const DEFAULT_RESPONSE = {
  answer:'আপনার প্রশ্নটি বুঝেছি। আরও নির্দিষ্ট পরামর্শের জন্য ফসলের নাম বলুন — যেমন ধান, আলু, সবজি। আপনার জমির অবস্থান অনুযায়ী বন্যার পূর্বাভাসও জানাতে পারি।',
  tip:'💡 নিকটস্থ উপজেলা কৃষি অফিসে যোগাযোগ করুন: ১৬১২৩',
};

function getMockResponse(text) {
  if (!text) return DEFAULT_RESPONSE;
  const lower = text.toLowerCase();
  const found = MOCK_RESPONSES.find(r => r.match.some(m => lower.includes(m)));
  return found || DEFAULT_RESPONSE;
}

function Waveform({ active }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:3, height:36 }}>
      {Array.from({ length:14 }).map((_,i) => (
        <div key={i} style={{
          width:3, borderRadius:3, background: active ? '#4CAF50' : '#2a4a2a',
          height: active ? undefined : 4,
          animation: active ? `wave ${0.35 + (i%4)*0.15}s ease-in-out infinite alternate` : 'none',
          animationDelay: active ? `${i*0.05}s` : '0s',
          minHeight: 3, maxHeight: 32,
        }}/>
      ))}
    </div>
  );
}

function ChatBubble({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div style={{
      display:'flex', flexDirection: isUser ? 'row-reverse' : 'row',
      alignItems:'flex-end', gap:8, marginBottom:14,
      animation:'fadeIn 0.3s ease',
    }}>
      <div style={{
        width:34, height:34, borderRadius:'50%', flexShrink:0,
        background: isUser ? '#4E342E' : '#1B5E20',
        display:'flex', alignItems:'center', justifyContent:'center',
        fontSize:16, boxShadow:'0 2px 8px rgba(0,0,0,0.3)',
      }}>
        {isUser ? '👨‍🌾' : '🌾'}
      </div>
      <div style={{ maxWidth:'78%' }}>
        <div style={{
          background: isUser ? '#3E2723' : '#1B5E20',
          color:'#fff', lineHeight:1.65, fontSize:14,
          borderRadius: isUser ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
          padding:'10px 14px',
          fontFamily:"'Hind Siliguri', sans-serif",
          boxShadow: isUser ? '0 2px 10px rgba(62,39,35,0.4)' : '0 2px 10px rgba(27,94,32,0.4)',
        }}>
          {msg.text}
        </div>
        {msg.tip && (
          <div style={{
            background:'rgba(255,193,7,0.1)', border:'1px solid rgba(255,193,7,0.3)',
            borderRadius:8, padding:'6px 10px', marginTop:5,
            fontSize:12, color:'#FFD54F', fontFamily:"'Hind Siliguri',sans-serif",
          }}>
            {msg.tip}
          </div>
        )}
        {/* Speak button for AI responses */}
        {!isUser && (
          <button onClick={() => {
            const u = new SpeechSynthesisUtterance(msg.text);
            u.lang = 'bn-BD'; u.rate = 0.85;
            window.speechSynthesis.speak(u);
          }} style={{
            marginTop:5, background:'rgba(76,175,80,0.15)',
            border:'1px solid rgba(76,175,80,0.3)',
            borderRadius:16, padding:'3px 10px',
            color:'#81C784', fontSize:11, cursor:'pointer',
            fontFamily:"'Hind Siliguri',sans-serif",
          }}>
            🔊 শুনুন
          </button>
        )}
      </div>
    </div>
  );
}

export default function FarmerApp() {
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | recording | thinking
  const [isRecording, setIsRecording] = useState(false);
  const [liveText, setLiveText]   = useState('');
  const { divisions } = useFloodStore();
  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior:'smooth' });
  }, [messages, status]);

  // Auto-inject flood alert if critical
  useEffect(() => {
    const criticals = divisions.filter(d => d.alert === 'CRITICAL');
    if (criticals.length > 0 && messages.length === 0) {
      const names = criticals.map(d => d.nameBn).join(', ');
      setMessages([{
        id:0, role:'assistant', time:now(),
        text:`⚠️ সতর্কতা: ${names} বিভাগে আজ বন্যার উচ্চ ঝুঁকি আছে। কৃষকদের এখনই ফসল রক্ষার পদক্ষেপ নিতে বলা হচ্ছে।`,
        tip:`💡 আপনার ফসলের নাম বলুন, আমি নির্দিষ্ট পরামর্শ দেব।`,
      }]);
    }
  }, [divisions]);

  const now = () => new Date().toLocaleTimeString('bn-BD', { hour:'2-digit', minute:'2-digit' });

  const sendMessage = useCallback(async (text) => {
    if (!text.trim()) return;
    setLiveText('');

    setMessages(prev => [...prev, { id:Date.now(), role:'user', text, time:now() }]);
    setStatus('thinking');

    // Simulate API latency (replace with real API call in Week 3)
    await new Promise(r => setTimeout(r, 1200 + Math.random() * 800));

    const response = getMockResponse(text);
    setMessages(prev => [...prev, {
      id:Date.now()+1, role:'assistant',
      text:response.answer, tip:response.tip, time:now(),
    }]);
    setStatus('idle');

    // Auto-speak response
    const u = new SpeechSynthesisUtterance(response.answer);
    u.lang = 'bn-BD'; u.rate = 0.85;
    window.speechSynthesis.speak(u);
  }, []);

  const startRecording = useCallback(() => {
    if (isRecording) return;
    window.speechSynthesis.cancel();
    setIsRecording(true);
    setStatus('recording');
    setLiveText('');

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      const rec = new SR();
      rec.lang = 'bn-BD';
      rec.continuous = false;
      rec.interimResults = true;
      rec.onresult = (e) => {
        const t = Array.from(e.results).map(r => r[0].transcript).join('');
        setLiveText(t);
      };
      rec.onerror = () => setLiveText('ধানে ব্লাস্ট রোগ হয়েছে, কী করব?');
      rec.onend = () => {
        setIsRecording(false);
        const final = recognitionRef.current?._lastText || 'বন্যা আসলে কী করব?';
        sendMessage(final);
      };
      // Store last text for onend
      rec.onresult = (e) => {
        const t = Array.from(e.results).map(r => r[0].transcript).join('');
        setLiveText(t);
        if (recognitionRef.current) recognitionRef.current._lastText = t;
      };
      recognitionRef.current = rec;
      rec.start();
    } else {
      // Fallback for browsers without Speech API
      setTimeout(() => {
        setIsRecording(false);
        setStatus('idle');
        sendMessage('ধানে ব্লাস্ট রোগ হয়েছে, কী করব?');
      }, 2000);
    }
  }, [isRecording, sendMessage]);

  const stopRecording = useCallback(() => {
    if (!isRecording) return;
    setIsRecording(false);
    recognitionRef.current?.stop();
  }, [isRecording]);

  const QUICK_QUESTIONS = ['ধানে রোগ হয়েছে', 'বন্যায় কী করব', 'সার কতটুকু দেব', 'আলুর পোকা'];

  return (
    <div style={{ height:'calc(100vh - 64px)', display:'flex', flexDirection:'column', background:'linear-gradient(180deg,#0a1a0c 0%, #050d06 100%)' }}>

      {/* Header */}
      <div style={{
        background:'rgba(5,13,6,0.97)', backdropFilter:'blur(12px)',
        borderBottom:'1px solid rgba(76,175,80,0.12)',
        padding:'12px 16px', display:'flex', alignItems:'center', gap:10, flexShrink:0,
      }}>
        <div style={{
          width:38, height:38, borderRadius:'50%',
          background:'linear-gradient(135deg,#2E7D32,#1B5E20)',
          display:'flex', alignItems:'center', justifyContent:'center', fontSize:20,
        }}>🌾</div>
        <div>
          <div style={{ fontSize:15, fontWeight:700, color:'#E0F7FA', fontFamily:"'Hind Siliguri',sans-serif" }}>কৃষি বন্ধু</div>
          <div style={{ fontSize:10, color:'#66BB6A', display:'flex', alignItems:'center', gap:4 }}>
            <div style={{ width:6, height:6, borderRadius:'50%', background:'#66BB6A', animation:'pulse 1.5s infinite' }}/>
            অনলাইনে আছি
          </div>
        </div>
        <div style={{ marginLeft:'auto', display:'flex', gap:6 }}>
          {[{ label:'মডেল', val:'Claude' },{ label:'ভাষা', val:'বাংলা' }].map(b => (
            <div key={b.label} style={{
              background:'rgba(76,175,80,0.1)', border:'1px solid rgba(76,175,80,0.2)',
              borderRadius:6, padding:'2px 8px', fontSize:9,
              color:'#81C784', fontFamily:"'Hind Siliguri',sans-serif",
            }}>
              {b.label}: {b.val}
            </div>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex:1, overflowY:'auto', padding:'14px 12px', display:'flex', flexDirection:'column' }}>
        {messages.length === 0 && (
          <div style={{
            flex:1, display:'flex', flexDirection:'column',
            alignItems:'center', justifyContent:'center', gap:14,
            opacity:0.6, padding:'20px',
          }}>
            <div style={{ fontSize:52, animation:'fadeIn 0.5s ease' }}>🎤</div>
            <div style={{
              textAlign:'center', color:'rgba(255,255,255,0.45)',
              fontSize:15, lineHeight:1.8, fontFamily:"'Hind Siliguri',sans-serif",
            }}>
              বোতামে চেপে ধরুন<br/>
              এবং আপনার সমস্যা বলুন
            </div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:7, justifyContent:'center' }}>
              {QUICK_QUESTIONS.map(q => (
                <button key={q} onClick={() => sendMessage(q)} style={{
                  background:'rgba(76,175,80,0.1)', border:'1px solid rgba(76,175,80,0.25)',
                  borderRadius:20, padding:'7px 14px', color:'#81C784',
                  fontSize:13, cursor:'pointer', fontFamily:"'Hind Siliguri',sans-serif",
                }}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map(m => <ChatBubble key={m.id} msg={m}/>)}

        {status === 'thinking' && (
          <div style={{ display:'flex', gap:8, alignItems:'flex-end', marginBottom:14, animation:'fadeIn 0.3s ease' }}>
            <div style={{ width:34, height:34, borderRadius:'50%', background:'#1B5E20', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}>🌾</div>
            <div style={{ background:'#1B5E20', borderRadius:'4px 16px 16px 16px', padding:'12px 16px', display:'flex', gap:5, alignItems:'center' }}>
              {[0,1,2].map(i => (
                <div key={i} style={{ width:7, height:7, borderRadius:'50%', background:'#66BB6A', animation:`pulse 1s ${i*0.2}s infinite` }}/>
              ))}
            </div>
          </div>
        )}

        {liveText && (
          <div style={{
            background:'rgba(255,193,7,0.08)', border:'1px solid rgba(255,193,7,0.2)',
            borderRadius:8, padding:'8px 12px', marginBottom:10,
            fontSize:13, color:'#FFD54F', fontFamily:"'Hind Siliguri',sans-serif",
          }}>
            🎙️ {liveText}
          </div>
        )}
        <div ref={chatEndRef}/>
      </div>

      {/* Voice input bar */}
      <div style={{
        background:'rgba(5,13,6,0.98)', backdropFilter:'blur(16px)',
        borderTop:'1px solid rgba(76,175,80,0.1)',
        padding:'12px 16px 16px', flexShrink:0,
      }}>
        <div style={{ display:'flex', justifyContent:'center', marginBottom:10 }}>
          <Waveform active={isRecording}/>
        </div>

        <div style={{ display:'flex', alignItems:'center', gap:14, justifyContent:'center' }}>
          {/* Clear */}
          <button onClick={() => { setMessages([]); window.speechSynthesis.cancel(); }} style={{
            width:44, height:44, borderRadius:'50%',
            background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.08)',
            color:'rgba(255,255,255,0.4)', fontSize:16, cursor:'pointer',
          }}>
            🗑️
          </button>

          {/* Main mic */}
          <div style={{ position:'relative' }}>
            {isRecording && [1,2].map(i => (
              <div key={i} style={{
                position:'absolute', top:'50%', left:'50%',
                transform:'translate(-50%,-50%)',
                width:70+i*10, height:70+i*10, borderRadius:'50%',
                border:'1px solid rgba(239,83,80,0.4)',
                animation:`pulse ${1+i*0.3}s ${i*0.2}s infinite`,
                pointerEvents:'none',
              }}/>
            ))}
            <button
              onMouseDown={startRecording} onMouseUp={stopRecording}
              onTouchStart={(e) => { e.preventDefault(); startRecording(); }}
              onTouchEnd={(e) => { e.preventDefault(); stopRecording(); }}
              style={{
                width:72, height:72, borderRadius:'50%', border:'none',
                background: isRecording
                  ? 'radial-gradient(circle at 30% 30%,#EF5350,#B71C1C)'
                  : 'radial-gradient(circle at 30% 30%,#66BB6A,#2E7D32)',
                fontSize:30, cursor:'pointer',
                boxShadow: isRecording ? '0 4px 28px rgba(239,83,80,0.5)' : '0 4px 28px rgba(46,125,50,0.5)',
                transition:'all 0.2s', position:'relative', zIndex:2,
                display:'flex', alignItems:'center', justifyContent:'center',
                userSelect:'none', WebkitUserSelect:'none',
              }}
            >
              {isRecording ? '⏹' : '🎤'}
            </button>
          </div>

          {/* Mute */}
          <button onClick={() => window.speechSynthesis.cancel()} style={{
            width:44, height:44, borderRadius:'50%',
            background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.08)',
            color:'rgba(255,255,255,0.4)', fontSize:16, cursor:'pointer',
          }}>
            🔇
          </button>
        </div>

        <p style={{
          textAlign:'center', color:'rgba(255,255,255,0.25)',
          fontSize:11, marginTop:8, fontFamily:"'Hind Siliguri',sans-serif",
        }}>
          {isRecording ? 'ছেড়ে দিন থামাতে' : 'চেপে ধরুন এবং বলুন'}
        </p>
      </div>
    </div>
  );
}