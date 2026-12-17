import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../toast.jsx';
import { Badge, Empty, PageHead, Spinner } from '../components/ui.jsx';
import { fmtDate, money, daysFromNow } from '../utils.js';

export const STATUSES = ['proposal', 'active', 'on-hold', 'completed', 'cancelled'];

export default function Projects() {
  const { user } = useAuth();
  const toast = useToast();
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const t = setTimeout(() => api.get('/projects', { params: { q, status } }).then((r) => setList(r.data)).catch((e) => toast(errMsg(e), 'error')), 250);
    return () => clearTimeout(t);
  }, [q, status, toast]);

  return (
    <>
      <PageHead title="Projects" sub="Track scope, milestones and deadlines.">
        <Link to="/projects/new" className="btn primary">+ New project</Link>
      </PageHead>
      <div className="toolbar">
        <input placeholder="Search projects..." value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {!list ? <Spinner /> : list.length === 0 ? (
        <Empty title="No projects yet" text="Create one manually or let the AI draft the plan for you." action={<div className="row gap center-row"><Link className="btn primary" to="/projects/new">New project</Link><Link className="btn" to="/ai">Use AI</Link></div>} />
      ) : (
        <div className="cards">
          {list.map((p) => {
            const done = p.milestones.filter((m) => m.done).length;
            const pct = p.milestones.length ? Math.round((done / p.milestones.length) * 100) : 0;
            const n = p.deadline ? daysFromNow(p.deadline) : null;
            return (
              <Link to={`/projects/${p._id}`} className="card project-card" key={p._id}>
                <div className="row between"><Badge value={p.status} /><span className="muted small">{p.client?.name || 'No client'}</span></div>
                <h3>{p.title}</h3>
                <div className="progress"><div style={{ width: `${pct}%` }} /></div>
                <div className="row between muted small"><span>{done}/{p.milestones.length} milestones</span><span>{money(p.budget, user.currency)}</span></div>
                {p.deadline && (
                  <div className={`small ${n < 0 && !['completed', 'cancelled'].includes(p.status) ? 'text-late' : 'muted'}`}>
                    Due {fmtDate(p.deadline)}{!['completed', 'cancelled'].includes(p.status) && (n < 0 ? ` (${Math.abs(n)}d overdue)` : ` (in ${n}d)`)}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
