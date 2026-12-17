import { money } from '../utils.js';

export default function LineItems({ items, onChange, currency }) {
  const set = (i, patch) => onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  return (
    <div className="items">
      <div className="items-head"><span>Description</span><span>Qty</span><span>Unit price</span><span>Amount</span><span /></div>
      {items.map((it, i) => (
        <div className="items-row" key={i}>
          <input value={it.description} placeholder="e.g. Homepage design" onChange={(e) => set(i, { description: e.target.value })} />
          <input type="number" min="0" step="any" value={it.quantity} onChange={(e) => set(i, { quantity: e.target.value })} />
          <input type="number" min="0" step="any" value={it.unitPrice} onChange={(e) => set(i, { unitPrice: e.target.value })} />
          <span className="amount">{money((+it.quantity || 0) * (+it.unitPrice || 0), currency)}</span>
          <button type="button" className="icon-btn" aria-label="Remove line" disabled={items.length === 1} onClick={() => onChange(items.filter((_, x) => x !== i))}>x</button>
        </div>
      ))}
      <button type="button" className="btn ghost small" onClick={() => onChange([...items, { description: '', quantity: 1, unitPrice: 0 }])}>+ Add line</button>
    </div>
  );
}
