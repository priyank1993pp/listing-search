import { useState, useEffect, useRef } from 'react';
import { searchListings } from './api';
import type { SearchParams, SearchResponse } from './types';
import SearchForm from './components/SearchForm';
import ResultsList from './components/ResultsList';
import Pagination from './components/Pagination';

const DEFAULT_PARAMS: SearchParams = {
  minPrice:'', maxPrice:'', minBedrooms:'',
  city:'', keyword:'', targetBudget:'',
  sortBy:'relevance',
  page:1, pageSize:10,
};

const DEBOUNCE_MS = 450;

export default function App() {
  const [params, setParams]     = useState<SearchParams>(DEFAULT_PARAMS);
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [pending, setPending]   = useState(false); // debounce in-flight

  const debounceRef   = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const skipEffectRef = useRef(false);  // prevent double-fire after fireNow()
  const isFirstRun    = useRef(true);

  async function executeSearch(p: SearchParams) {
    setPending(false);
    setLoading(true);
    setError(null);
    try {
      const data = await searchListings(p);
      setResponse(data);
      setSearched(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unexpected error occurred');
      setResponse(null);
    } finally {
      setLoading(false);
    }
  }

  // ── Auto-search: debounce fires whenever params change ───────────────
  useEffect(() => {
    if (skipEffectRef.current) {
      skipEffectRef.current = false;
      return;
    }
    const delay = isFirstRun.current ? 0 : DEBOUNCE_MS;
    isFirstRun.current = false;

    if (delay > 0) setPending(true);

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => executeSearch(params), delay);
    return () => clearTimeout(debounceRef.current);
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps

  // Immediate search — bypasses debounce (used by button & pagination)
  function fireNow(overrides?: Partial<SearchParams>) {
    clearTimeout(debounceRef.current);
    skipEffectRef.current = true;
    const p = { ...params, ...overrides };
    setParams(p);
    executeSearch(p);
  }

  return (
    <div>
      {/* ── Hero Header ─────────────────────────────── */}
      <header style={{
        background:'linear-gradient(135deg,#0f172a 0%,#1e3a8a 52%,#4338ca 100%)',
        padding:'52px 24px 72px',
        position:'relative',
        overflow:'hidden',
      }}>
        {/* Dot grid */}
        <div style={{
          position:'absolute', inset:0, pointerEvents:'none',
          backgroundImage:'radial-gradient(circle, rgba(165,180,252,0.18) 1px, transparent 1px)',
          backgroundSize:'28px 28px',
        }} />
        {/* Ambient blobs */}
        <div style={{ position:'absolute', width:520, height:520, borderRadius:'50%',
          background:'rgba(99,102,241,0.18)', top:-220, right:-80,
          filter:'blur(80px)', pointerEvents:'none' }} />
        <div style={{ position:'absolute', width:320, height:320, borderRadius:'50%',
          background:'rgba(6,182,212,0.14)', bottom:-120, left:60,
          filter:'blur(70px)', pointerEvents:'none' }} />
        <div style={{ position:'absolute', width:200, height:200, borderRadius:'50%',
          background:'rgba(167,139,250,0.12)', top:40, left:'40%',
          filter:'blur(50px)', pointerEvents:'none' }} />

        <div style={{ maxWidth:900, margin:'0 auto', position:'relative' }}>
          {/* Pill badge */}
          <div style={{ display:'inline-flex', alignItems:'center', gap:6,
            background:'rgba(99,102,241,0.22)',
            border:'1px solid rgba(165,180,252,0.35)',
            borderRadius:20, padding:'5px 14px', marginBottom:18 }}>
            <div style={{ width:7, height:7, borderRadius:'50%', background:'#818cf8',
              animation:'pulseRing 2s ease infinite' }} />
            <span style={{ color:'#c7d2fe', fontSize:11, fontWeight:700,
              letterSpacing:'0.1em', textTransform:'uppercase' }}>
              Property Search
            </span>
          </div>

          <h1 style={{
            margin:'0 0 14px',
            fontSize:'clamp(30px,5.5vw,52px)',
            fontWeight:800,
            letterSpacing:'-2px',
            lineHeight:1.08,
            background:'linear-gradient(90deg,#fff 20%,#c7d2fe 60%,#a5b4fc)',
            WebkitBackgroundClip:'text',
            WebkitTextFillColor:'transparent',
            backgroundClip:'text',
            color:'transparent',
          }}>
            Find Your Perfect<br />Home
          </h1>

          <p style={{ color:'#94a3b8', fontSize:16, maxWidth:460, lineHeight:1.6 }}>
            Filters update results live. Add a target budget to rank by relevance and recency.
          </p>

          {/* Stats pills */}
          {searched && response && !loading && (
            <div style={{ display:'flex', gap:10, marginTop:24, flexWrap:'wrap',
              animation:'fadeInUp 0.4s ease both' }}>
              {[
                { label:'Listings', value: response.totalCount.toLocaleString() },
                { label:'Page',     value: `${response.page} / ${Math.max(1,response.totalPages)}` },
              ].map(s => (
                <div key={s.label} style={{ background:'rgba(255,255,255,0.1)',
                  border:'1px solid rgba(255,255,255,0.15)', borderRadius:10,
                  padding:'6px 16px', display:'flex', flexDirection:'column', gap:1 }}>
                  <span style={{ color:'#94a3b8', fontSize:10, textTransform:'uppercase',
                    letterSpacing:'0.08em', fontWeight:600 }}>{s.label}</span>
                  <span style={{ color:'#fff', fontWeight:700, fontSize:16 }}>{s.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* ── Main ────────────────────────────────────── */}
      <main style={{ maxWidth:900, margin:'-36px auto 0', padding:'0 16px 60px', position:'relative' }}>

        {/* Search Card */}
        <div style={{
          background:'#fff',
          borderRadius:18,
          boxShadow:'0 24px 64px rgba(15,23,42,0.14),0 2px 8px rgba(15,23,42,0.06)',
          padding:'28px 28px 22px',
          marginBottom:28,
          border:'1px solid rgba(226,232,240,0.9)',
        }}>
          {/* Live indicator bar */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between',
            marginBottom:18 }}>
            <span style={{ fontWeight:700, fontSize:14, color:'#0f172a' }}>Filters</span>
            <div style={{ display:'flex', alignItems:'center', gap:6,
              background: pending || loading ? '#fffbeb' : '#f0fdf4',
              border:`1px solid ${pending || loading ? '#fde68a' : '#bbf7d0'}`,
              borderRadius:20, padding:'4px 12px',
              transition:'all 0.3s ease' }}>
              <div style={{
                width:7, height:7, borderRadius:'50%',
                background: loading ? '#f59e0b' : pending ? '#fbbf24' : '#22c55e',
                animation: (loading || pending) ? 'pulseRing 1s ease infinite' : 'none',
                transition:'background 0.3s ease',
              }} />
              <span style={{ fontSize:11, fontWeight:700,
                color: loading ? '#92400e' : pending ? '#78350f' : '#166534',
                letterSpacing:'0.06em', textTransform:'uppercase',
                transition:'color 0.3s ease' }}>
                {loading ? 'Searching…' : pending ? 'Updating…' : 'Live'}
              </span>
            </div>
          </div>

          <SearchForm
            params={params}
            onChange={setParams}
            onSubmit={() => fireNow({ page: 1 })}
            loading={loading}
          />
        </div>

        {/* Loading Spinner */}
        {loading && (
          <div style={{ display:'flex', flexDirection:'column',
            alignItems:'center', padding:'56px 0', gap:16 }}>
            <div style={{ width:48, height:48, border:'3.5px solid #e2e8f0',
              borderTopColor:'#4f46e5', borderRadius:'50%',
              animation:'spin 0.75s linear infinite' }} />
            <span style={{ color:'#94a3b8', fontSize:14 }}>Searching listings…</span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{ background:'linear-gradient(135deg,#fef2f2,#fff5f5)',
            border:'1px solid #fecaca', borderRadius:14, padding:'18px 22px',
            display:'flex', alignItems:'flex-start', gap:14, marginBottom:16,
            animation:'fadeInUp 0.3s ease both' }}>
            <div style={{ width:38, height:38, borderRadius:'50%', background:'#fee2e2',
              flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:20, color:'#ef4444', fontWeight:700 }}>!</div>
            <div>
              <div style={{ fontWeight:700, color:'#991b1b', fontSize:14, marginBottom:3 }}>
                Search Error
              </div>
              <div style={{ color:'#b91c1c', fontSize:14 }}>{error}</div>
            </div>
          </div>
        )}

        {/* Results */}
        {!loading && searched && !error && response && (
          <>
            <div style={{ display:'flex', alignItems:'center',
              justifyContent:'space-between', marginBottom:16,
              flexWrap:'wrap', gap:8 }}>
              <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                <div style={{ width:4, height:22, borderRadius:2,
                  background:'linear-gradient(180deg,#4f46e5,#06b6d4)' }} />
                <span style={{ fontWeight:700, fontSize:17, color:'#0f172a' }}>
                  {response.totalCount === 0
                    ? 'No listings found'
                    : `${response.totalCount.toLocaleString()} listing${response.totalCount !== 1 ? 's' : ''} found`}
                </span>
              </div>
              {response.totalPages > 1 && (
                <span style={{ fontSize:13, color:'#64748b', background:'#f8fafc',
                  padding:'5px 14px', borderRadius:20,
                  border:'1px solid #e2e8f0', fontWeight:500 }}>
                  Page {response.page} of {response.totalPages}
                </span>
              )}
            </div>

            <ResultsList results={response.results} />

            <Pagination
              page={response.page}
              totalPages={response.totalPages}
              totalCount={response.totalCount}
              pageSize={response.pageSize}
              onPageChange={p => fireNow({ page: p })}
            />
          </>
        )}
      </main>
    </div>
  );
}
