import { useState } from 'react';
import type { ListingResult } from '../types';

interface Props { results: ListingResult[]; }

const CARD_GRADIENTS = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #f97316 0%, #ef4444 100%)',
  'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
  'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)',
  'linear-gradient(135deg, #84cc16 0%, #06b6d4 100%)',
  'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)',
];

export default function ResultsList({ results }: Props) {
  if (results.length === 0) {
    return (
      <div style={{ textAlign:'center', padding:'64px 0', animation:'fadeInUp 0.4s ease both' }}>
        <div style={{
          width:80, height:80, borderRadius:'50%',
          background:'linear-gradient(135deg, #eff6ff, #e0e7ff)',
          display:'flex', alignItems:'center', justifyContent:'center',
          margin:'0 auto 18px', fontSize:36,
          boxShadow:'0 8px 32px rgba(79,70,229,0.12)',
          animation:'floatY 3s ease infinite',
        }}>🔍</div>
        <div style={{ fontWeight:700, fontSize:18, color:'#0f172a', marginBottom:8 }}>No listings found</div>
        <div style={{ color:'#64748b', fontSize:14 }}>Try adjusting your filters or clearing the city / keyword.</div>
      </div>
    );
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
      {results.map((r, idx) => (
        <Card
          key={`${r.source}-${r.id}`}
          r={r}
          rank={idx + 1}
          delay={idx * 0.055}
          gradient={CARD_GRADIENTS[idx % CARD_GRADIENTS.length]}
        />
      ))}
    </div>
  );
}

function Card({ r, rank, delay, gradient }: {
  r: ListingResult; rank: number; delay: number; gradient: string;
}) {
  const pct = Math.round(r.relevanceScore * 100);

  return (
    <div className="listing-card" style={{
      background:'#fff',
      borderRadius:20,
      border:'1px solid #e8edf5',
      boxShadow:'0 4px 16px rgba(15,23,42,0.07)',
      overflow:'hidden',
      animation:'fadeInUp 0.35s ease both',
      animationDelay:`${delay}s`,
    }}>

      {/* ── Gradient image placeholder ── */}
      <div style={{ height:108, background:gradient, position:'relative', overflow:'hidden' }}>
        {/* Light blob accents */}
        <div style={{
          position:'absolute', inset:0, pointerEvents:'none',
          backgroundImage:
            'radial-gradient(circle at 15% 55%, rgba(255,255,255,0.14) 0%, transparent 45%),' +
            'radial-gradient(circle at 82% 18%, rgba(255,255,255,0.1) 0%, transparent 38%)',
        }} />
        {/* Dot grid */}
        <div style={{
          position:'absolute', inset:0, pointerEvents:'none',
          backgroundImage:'radial-gradient(circle, rgba(255,255,255,0.12) 1px, transparent 1px)',
          backgroundSize:'22px 22px',
        }} />

        {/* Source — glass pill, top-left */}
        <div style={{ position:'absolute', top:12, left:14 }}>
          <span style={{
            background:'rgba(0,0,0,0.28)', backdropFilter:'blur(8px)',
            border:'1px solid rgba(255,255,255,0.22)',
            borderRadius:20, padding:'3px 11px',
            fontSize:10, fontWeight:800, color:'#fff',
            letterSpacing:'0.07em', textTransform:'uppercase',
          }}>{r.source}</span>
        </div>

        {/* Status — glass pill, top-right */}
        <div style={{ position:'absolute', top:12, right:14 }}>
          <StatusBadge status={r.status} />
        </div>

        {/* Rank circle — overlaps bottom of header */}
        <div style={{
          position:'absolute', bottom:'-18px', left:22,
          width:44, height:44, borderRadius:'50%',
          background:'#fff',
          boxShadow:'0 4px 16px rgba(0,0,0,0.13)',
          display:'flex', alignItems:'center', justifyContent:'center',
          zIndex:2,
        }}>
          <span style={{
            fontWeight:900, fontSize:14,
            background: gradient,
            WebkitBackgroundClip:'text',
            WebkitTextFillColor:'transparent',
            backgroundClip:'text',
          }}>#{rank}</span>
        </div>
      </div>

      {/* ── Card body ── */}
      <div style={{ padding:'28px 22px 20px' }}>

        {/* Address + Price */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:12, flexWrap:'wrap' }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontWeight:700, fontSize:16, color:'#0f172a',
              whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
              {r.address}
            </div>
            <div style={{ color:'#64748b', fontSize:13, marginTop:3 }}>
              {r.city}, {r.state} {r.zip}
            </div>
          </div>
          <div style={{ textAlign:'right', flexShrink:0 }}>
            <div style={{
              fontWeight:800, fontSize:22, color:'#0f172a', letterSpacing:'-0.5px',
              background:'linear-gradient(135deg, #0f172a, #334155)',
              WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent',
              backgroundClip:'text',
            }}>
              ${r.price.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Stat pills */}
        <div style={{ display:'flex', gap:7, marginTop:14, flexWrap:'wrap' }}>
          <span className="stat-pill"><BedIcon /> {r.bedrooms} bed</span>
          <span className="stat-pill"><BathIcon /> {r.bathrooms} bath</span>
          <span className="stat-pill"><SqftIcon /> {r.sqft.toLocaleString()} sqft</span>
          <span className="stat-pill"><CalIcon /> {r.listedDate}</span>
        </div>

        {/* Description — clamped to 2 lines */}
        <p style={{
          margin:'12px 0 0', fontSize:13, color:'#64748b', lineHeight:1.65,
          display:'-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical' as const,
          overflow:'hidden',
        }}>
          {r.description}
        </p>

        {/* Relevance score */}
        <div style={{ marginTop:14 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:6 }}>
            <span style={{ fontSize:11, fontWeight:700, color:'#94a3b8',
              textTransform:'uppercase', letterSpacing:'0.08em' }}>
              Relevance
            </span>
            <span style={{
              fontSize:12, fontWeight:800, color: scoreColor(r.relevanceScore),
              background: scoreBg(r.relevanceScore),
              padding:'2px 9px', borderRadius:20,
            }}>
              {pct}%
            </span>
          </div>
          <div style={{ height:7, background:'#f1f5f9', borderRadius:4, overflow:'hidden' }}>
            <div style={{
              height:'100%',
              width:`${pct}%`,
              background: scoreGradient(r.relevanceScore),
              borderRadius:4,
              transformOrigin:'left',
              animation:'scoreGrow 0.65s cubic-bezier(0.34,1.56,0.64,1) both',
              animationDelay:`${delay + 0.1}s`,
            }} />
          </div>
        </div>

        {/* Duplicates */}
        {(r.duplicates?.length ?? 0) > 0 && <DuplicateBadge duplicates={r.duplicates} />}
      </div>
    </div>
  );
}

function DuplicateBadge({ duplicates }: { duplicates: ListingResult[] }) {
  const [open, setOpen] = useState(false);
  const count = duplicates.length;
  return (
    <div style={{ marginTop:12 }}>
      <button type="button" onClick={() => setOpen(o => !o)} style={{
        display:'inline-flex', alignItems:'center', gap:7,
        background: open ? '#ede9fe' : '#f5f3ff',
        border:'1px solid #c4b5fd',
        borderRadius:20, padding:'5px 14px 5px 8px',
        fontSize:12, fontWeight:600, color:'#5b21b6',
        cursor:'pointer', transition:'all 0.15s ease',
      }}>
        <span style={{
          width:20, height:20, borderRadius:'50%',
          background:'linear-gradient(135deg, #7c3aed, #a855f7)',
          color:'#fff', display:'inline-flex', alignItems:'center',
          justifyContent:'center', fontSize:10, fontWeight:800, flexShrink:0,
        }}>{count}</span>
        {count === 1 ? '1 older duplicate' : `${count} older duplicates`}
        <span style={{ fontSize:9, opacity:0.7 }}>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div style={{
          marginTop:10, borderLeft:'3px solid #c4b5fd',
          paddingLeft:14, display:'flex', flexDirection:'column', gap:8,
          animation:'fadeInUp 0.2s ease both',
        }}>
          {duplicates.map(d => (
            <div key={`${d.source}-${d.id}`} style={{
              background:'#faf5ff', borderRadius:10,
              border:'1px solid #ede9fe', padding:'10px 14px',
            }}>
              <div style={{ display:'flex', justifyContent:'space-between', flexWrap:'wrap', gap:6 }}>
                <div>
                  <span style={{ fontWeight:600, color:'#1e293b', fontSize:13 }}>{d.address}</span>
                  <span style={{ color:'#94a3b8', marginLeft:6, fontSize:12 }}>{d.city}, {d.state}</span>
                </div>
                <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                  <span style={{ fontWeight:700, color:'#5b21b6', fontSize:13 }}>${d.price.toLocaleString()}</span>
                  <span style={{ fontSize:10, color:'#7c3aed', background:'#ede9fe',
                    padding:'2px 8px', borderRadius:10, fontWeight:700 }}>{d.source}</span>
                  <span style={{ fontSize:11, color:'#94a3b8' }}>{d.listedDate}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; dot: string }> = {
    active:  { bg:'rgba(21,128,61,0.82)',  dot:'#4ade80' },
    pending: { bg:'rgba(146,64,14,0.82)',  dot:'#fbbf24' },
    sold:    { bg:'rgba(153,27,27,0.82)',  dot:'#f87171' },
  };
  const s = map[status.toLowerCase()] ?? { bg:'rgba(71,85,105,0.8)', dot:'#94a3b8' };
  return (
    <span style={{
      display:'inline-flex', alignItems:'center', gap:5,
      background:s.bg, backdropFilter:'blur(8px)',
      border:'1px solid rgba(255,255,255,0.22)',
      borderRadius:20, padding:'3px 11px',
      fontSize:11, fontWeight:700, color:'#fff',
      letterSpacing:'0.04em', textTransform:'capitalize',
    }}>
      <span style={{ width:5, height:5, borderRadius:'50%', background:s.dot, flexShrink:0 }} />
      {status}
    </span>
  );
}

function scoreColor(score: number): string {
  if (score >= 0.75) return '#5b21b6';
  if (score >= 0.45) return '#0369a1';
  return '#78350f';
}

function scoreBg(score: number): string {
  if (score >= 0.75) return '#ede9fe';
  if (score >= 0.45) return '#e0f2fe';
  return '#fef3c7';
}

function scoreGradient(score: number): string {
  if (score >= 0.75) return 'linear-gradient(90deg, #818cf8, #8b5cf6)';
  if (score >= 0.45) return 'linear-gradient(90deg, #34d399, #06b6d4)';
  return 'linear-gradient(90deg, #fbbf24, #34d399)';
}

// ── Icons ─────────────────────────────────────────────────────────────────────

function BedIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 20v-6a2 2 0 012-2h16a2 2 0 012 2v6"/>
      <path d="M2 10V8a2 2 0 012-2h16a2 2 0 012 2v2"/>
      <line x1="6" y1="12" x2="6" y2="8"/>
    </svg>
  );
}

function BathIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12h16v2a7 7 0 01-14 0v-2z"/>
      <path d="M4 12V5a2 2 0 014 0v7"/>
    </svg>
  );
}

function SqftIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <path d="M3 9h18M9 3v18"/>
    </svg>
  );
}

function CalIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/>
      <line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  );
}
