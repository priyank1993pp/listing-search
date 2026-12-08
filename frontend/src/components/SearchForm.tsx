import { type FormEvent } from 'react';
import type { SearchParams } from '../types';

const PRICE_MIN  = 0;
const PRICE_MAX  = 2_000_000;
const PRICE_STEP = 10_000;

interface Props {
  params: SearchParams;
  onChange: (p: SearchParams) => void;
  onSubmit: () => void;
  loading: boolean;
}

const DEFAULTS: SearchParams = {
  minPrice:'', maxPrice:'', minBedrooms:'',
  city:'', keyword:'', targetBudget:'',
  sortBy:'relevance',
  page: 1, pageSize: 10,
};

export default function SearchForm({ params, onChange, onSubmit, loading }: Props) {
  function set(field: keyof SearchParams, value: string | number) {
    onChange({ ...params, [field]: value, page: 1 });
  }
  function handleSubmit(e: FormEvent) { e.preventDefault(); onSubmit(); }
  function reset() { onChange(DEFAULTS); }

  function handlePriceChange(min: string, max: string) {
    onChange({ ...params, minPrice: min, maxPrice: max, page: 1 });
  }

  // Chip label helpers
  function fmt(n: number) {
    if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
    return `$${(n / 1_000).toFixed(0)}k`;
  }
  let priceChipLabel = '';
  if (params.minPrice && params.maxPrice)  priceChipLabel = `${fmt(Number(params.minPrice))} – ${fmt(Number(params.maxPrice))}`;
  else if (params.minPrice)                priceChipLabel = `${fmt(Number(params.minPrice))}+`;
  else if (params.maxPrice)                priceChipLabel = `Up to ${fmt(Number(params.maxPrice))}`;

  return (
    <form onSubmit={handleSubmit}>

      {/* ── Price range slider (full width) ── */}
      <div style={{ marginBottom: 20 }}>
        <span style={{ fontSize:11, fontWeight:700, color:'#475569',
          letterSpacing:'0.06em', textTransform:'uppercase', display:'block', marginBottom:8 }}>
          Price Range
        </span>
        <PriceRangeSlider
          minPrice={params.minPrice}
          maxPrice={params.maxPrice}
          onChange={handlePriceChange}
        />
      </div>

      {/* ── Other filters grid ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(190px, 1fr))', gap:'14px 18px', marginBottom:22 }}>
        <Field label="Min Bedrooms">
          <input className="search-input" type="number" min={1} value={params.minBedrooms}
            onChange={e => set('minBedrooms', e.target.value)} placeholder="e.g. 2" style={inp} />
        </Field>
        <Field label="City">
          <input className="search-input" type="text" value={params.city}
            onChange={e => set('city', e.target.value)} placeholder="e.g. Springfield" style={inp} />
        </Field>
        <Field label="Description keyword">
          <input className="search-input" type="text" value={params.keyword}
            onChange={e => set('keyword', e.target.value)} placeholder="e.g. pet friendly" style={inp} />
        </Field>
        <Field label="Target Budget ($)" hint="Boosts listings priced near this value">
          <input className="search-input" type="number" min={0} value={params.targetBudget}
            onChange={e => set('targetBudget', e.target.value)} placeholder="e.g. 450,000" style={inp} />
        </Field>
        <Field label="Sort By">
          <select className="search-input" value={params.sortBy}
            onChange={e => set('sortBy', e.target.value)} style={inp}>
            <option value="relevance">Relevance</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest Listed</option>
            <option value="oldest">Oldest Listed</option>
            <option value="bedrooms_desc">Most Bedrooms</option>
            <option value="sqft_desc">Largest (sqft)</option>
          </select>
        </Field>
        <Field label="Results per page">
          <select className="search-input" value={params.pageSize}
            onChange={e => set('pageSize', Number(e.target.value))} style={inp}>
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </select>
        </Field>
      </div>

      {/* ── Action buttons ── */}
      <div style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
        <button type="submit" disabled={loading} className="search-btn primary" style={{
          padding:'11px 32px', fontSize:15, fontWeight:600,
          background:'linear-gradient(135deg, #4f46e5, #7c3aed)',
          color:'#fff', border:'none', borderRadius:10,
          letterSpacing:'0.015em',
          boxShadow:'0 4px 15px rgba(79,70,229,0.3)',
        }}>
          {loading
            ? <span style={{ display:'flex', alignItems:'center', gap:8 }}>
                <span style={{ width:14, height:14, border:'2px solid rgba(255,255,255,0.4)',
                  borderTopColor:'#fff', borderRadius:'50%', display:'inline-block',
                  animation:'spin 0.7s linear infinite' }} />
                Searching…
              </span>
            : 'Search Listings'}
        </button>

        <button type="button" onClick={reset} className="search-btn secondary" style={{
          padding:'11px 22px', fontSize:14, fontWeight:500,
          background:'transparent', color:'#64748b',
          border:'1.5px solid #e2e8f0', borderRadius:10,
        }}>
          Reset
        </button>

        {/* Active filter chips */}
        <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginLeft:4 }}>
          {priceChipLabel && <Chip label={priceChipLabel} onRemove={() => handlePriceChange('', '')} />}
          {params.city && <Chip label={`City: ${params.city}`} onRemove={() => set('city', '')} />}
          {params.keyword && <Chip label={`"${params.keyword}"`} onRemove={() => set('keyword', '')} />}
          {params.minBedrooms && <Chip label={`${params.minBedrooms}+ bd`} onRemove={() => set('minBedrooms', '')} />}
          {params.targetBudget && <Chip label={`Budget $${Number(params.targetBudget).toLocaleString()}`} onRemove={() => set('targetBudget', '')} />}
          {params.sortBy && params.sortBy !== 'relevance' && <Chip label={`Sort: ${params.sortBy.replace('_', ' ')}`} onRemove={() => set('sortBy', 'relevance')} />}
        </div>
      </div>
    </form>
  );
}

// ── Price Range Slider component ─────────────────────────────────────────────

function PriceRangeSlider({ minPrice, maxPrice, onChange }: {
  minPrice: string;
  maxPrice: string;
  onChange: (min: string, max: string) => void;
}) {
  const lo = minPrice ? Number(minPrice) : PRICE_MIN;
  const hi = maxPrice ? Number(maxPrice) : PRICE_MAX;

  function handleMin(e: React.ChangeEvent<HTMLInputElement>) {
    const v = Math.min(Number(e.target.value), hi - PRICE_STEP);
    onChange(v === PRICE_MIN ? '' : String(v), maxPrice);
  }

  function handleMax(e: React.ChangeEvent<HTMLInputElement>) {
    const v = Math.max(Number(e.target.value), lo + PRICE_STEP);
    onChange(minPrice, v === PRICE_MAX ? '' : String(v));
  }

  const loPercent = ((lo - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100;
  const hiPercent = ((hi - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100;

  // When min thumb is near the max end, raise its z-index so it stays grabbable
  const minZ = lo >= PRICE_MAX - PRICE_STEP * 2 ? 5 : 3;

  function label(n: number, isMax: boolean) {
    if (isMax && n === PRICE_MAX) return 'No max';
    if (!isMax && n === PRICE_MIN) return 'No min';
    if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
    return `$${(n / 1_000).toFixed(0)}k`;
  }

  return (
    <div>
      <div className="price-slider-wrap">
        <div className="price-slider-track" />
        <div className="price-slider-fill"
          style={{ left: `${loPercent}%`, right: `${100 - hiPercent}%` }} />
        <input
          type="range"
          min={PRICE_MIN} max={PRICE_MAX} step={PRICE_STEP}
          value={lo}
          onChange={handleMin}
          style={{ zIndex: minZ }}
        />
        <input
          type="range"
          min={PRICE_MIN} max={PRICE_MAX} step={PRICE_STEP}
          value={hi}
          onChange={handleMax}
          style={{ zIndex: 4 }}
        />
      </div>
      <div style={{ display:'flex', justifyContent:'space-between',
        fontSize:12, color:'#475569', marginTop:6, fontWeight:500 }}>
        <span>{label(lo, false)}</span>
        <span>{label(hi, true)}</span>
      </div>
    </div>
  );
}

// ── Helper components ────────────────────────────────────────────────────────

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label style={{ display:'flex', flexDirection:'column', gap:6 }}>
      <span style={{ display:'flex', alignItems:'center', gap:5 }}>
        <span style={{ fontSize:11, fontWeight:700, color:'#475569',
          letterSpacing:'0.06em', textTransform:'uppercase' }}>
          {label}
        </span>
        {hint && (
          <span style={{ fontSize:10, color:'#818cf8', background:'#eff6ff',
            border:'1px solid #c7d2fe', borderRadius:10, padding:'1px 7px',
            fontWeight:600, letterSpacing:'0.02em' }}>
            {hint}
          </span>
        )}
      </span>
      {children}
    </label>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:5,
      background:'#eff6ff', border:'1px solid #c7d2fe', borderRadius:20,
      padding:'3px 10px 3px 12px', fontSize:12, color:'#4f46e5', fontWeight:500 }}>
      {label}
      <button type="button" onClick={onRemove} style={{ background:'none', border:'none',
        cursor:'pointer', color:'#818cf8', fontSize:14, lineHeight:1, padding:0 }}>
        ×
      </button>
    </span>
  );
}

const inp: React.CSSProperties = {
  padding:'10px 12px',
  fontSize:14,
  border:'1.5px solid #e2e8f0',
  borderRadius:8,
  background:'#f8fafc',
  color:'#0f172a',
  width:'100%',
};
