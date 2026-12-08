interface Props {
  page: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  onPageChange: (p: number) => void;
}

export default function Pagination({ page, totalPages, totalCount, pageSize, onPageChange }: Props) {
  if (totalPages <= 1) return null;

  const start = (page - 1) * pageSize + 1;
  const end   = Math.min(page * pageSize, totalCount);

  const pages: number[] = [];
  for (let p = Math.max(1, page - 2); p <= Math.min(totalPages, page + 2); p++) pages.push(p);

  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
      gap:6, marginTop:28, flexWrap:'wrap',
      animation:'fadeInUp 0.4s ease both' }}>

      {/* Count label */}
      <span style={{ fontSize:13, color:'#94a3b8', marginRight:6 }}>
        {start}–{end} of {totalCount.toLocaleString()}
      </span>

      {/* Prev */}
      <NavBtn label="&#8592;" disabled={page === 1} onClick={() => onPageChange(page - 1)} />

      {/* First + ellipsis */}
      {pages[0] > 1 && (
        <>
          <PageBtn n={1} active={false} onClick={() => onPageChange(1)} />
          {pages[0] > 2 && <Dots />}
        </>
      )}

      {/* Window */}
      {pages.map(p => (
        <PageBtn key={p} n={p} active={p === page} onClick={() => onPageChange(p)} />
      ))}

      {/* Last + ellipsis */}
      {pages[pages.length - 1] < totalPages && (
        <>
          {pages[pages.length - 1] < totalPages - 1 && <Dots />}
          <PageBtn n={totalPages} active={false} onClick={() => onPageChange(totalPages)} />
        </>
      )}

      {/* Next */}
      <NavBtn label="&#8594;" disabled={page === totalPages} onClick={() => onPageChange(page + 1)} />
    </div>
  );
}

function PageBtn({ n, active, onClick }: { n: number; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`page-btn${active ? ' page-active' : ''}`} style={{
      width:38, height:38, borderRadius:10, border:'none',
      background: active ? 'linear-gradient(135deg,#4f46e5,#7c3aed)' : '#fff',
      color: active ? '#fff' : '#475569',
      fontWeight: active ? 700 : 500,
      fontSize:14,
      boxShadow: active
        ? '0 4px 14px rgba(79,70,229,0.4)'
        : '0 1px 3px rgba(15,23,42,0.08), inset 0 0 0 1px #e2e8f0',
      cursor:'pointer',
      display:'flex', alignItems:'center', justifyContent:'center',
    }}>
      {n}
    </button>
  );
}

function NavBtn({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} disabled={disabled} className="page-btn" style={{
      padding:'0 14px', height:38, borderRadius:10, border:'none',
      background:'#fff', color: disabled ? '#cbd5e1' : '#475569',
      fontWeight:600, fontSize:16,
      boxShadow:'0 1px 3px rgba(15,23,42,0.08), inset 0 0 0 1px #e2e8f0',
      cursor: disabled ? 'not-allowed' : 'pointer',
    }}
      dangerouslySetInnerHTML={{ __html: label }}
    />
  );
}

function Dots() {
  return <span style={{ color:'#94a3b8', fontSize:16, padding:'0 2px', userSelect:'none' }}>…</span>;
}
