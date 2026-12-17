import { useEffect } from 'react';

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">x</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Badge = ({ value }) => <span className={`badge b-${String(value).replace(/\s/g, '-')}`}>{value}</span>;

export const Empty = ({ title, text, action }) => (
  <div className="empty">
    <h3>{title}</h3>
    {text && <p>{text}</p>}
    {action}
  </div>
);

export const Spinner = () => <div className="center-block"><div className="spinner" /></div>;

export const PageHead = ({ title, sub, children }) => (
  <div className="page-head">
    <div>
      <h1>{title}</h1>
      {sub && <p className="muted">{sub}</p>}
    </div>
    <div className="row gap">{children}</div>
  </div>
);

export const Field = ({ label, children, hint }) => (
  <label className="field">
    <span>{label}</span>
    {children}
    {hint && <small className="muted">{hint}</small>}
  </label>
);

export const confirmDelete = (what) => window.confirm(`Delete this ${what}? This cannot be undone.`);
