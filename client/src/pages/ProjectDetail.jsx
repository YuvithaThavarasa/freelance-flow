import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../toast.jsx';
import { Badge, PageHead, Spinner, confirmDelete } from '../components/ui.jsx';
import { fmtDate, money } from '../utils.js';

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [p, setP] = useState(null);

  useEffect(() => {
    api.get(`/projects/${id}`).then((r) => setP(r.data)).catch((e) => toast(errMsg(e), 'error'));
  }, [id, toast]);

  if (!p) return <Spinner />;
  const done = p.milestones.filter((m) => m.done).length;
  const pct = p.milestones.length ? Math.round((done / p.milestones.length) * 100) : 0;

  async function toggle(m) {
    try {
      const { data } = await api.patch(`/projects/${id}/milestones/${m._id}`, { done: !m.done });
      setP({ ...data, client: p.client });
    } catch (e) { toast(errMsg(e), 'error'); }
  }
  async function remove() {
    if (!confirmDelete('project')) return;
    try { await api.delete(`/projects/${id}`); toast('Project deleted'); nav('/projects'); } catch (e) { toast(errMsg(e), 'error'); }
  }

  return (
    <>
      <PageHead title={p.title} sub={p.client ? `Client: ${p.client.name}` : 'No client assigned'}>
        <Link className="btn" to={`/projects/${id}/edit`}>Edit</Link>
        <button className="btn danger" onClick={remove}>Delete</button>
      </PageHead>
      <div className="stats">
        <div className="stat"><span>Status</span><Badge value={p.status} /></div>
        <div className="stat"><span>Budget</span><b>{money(p.budget, user.currency)}</b></div>
        <div className="stat"><span>Start</span><b className="sm">{fmtDate(p.startDate)}</b></div>
        <div className="stat"><span>Deadline</span><b className="sm">{fmtDate(p.deadline)}</b></div>
        <div className="stat"><span>Progress</span><b>{pct}%</b></div>
      </div>
      {p.description && <section className="card"><h3>Overview</h3><p className="pre">{p.description}</p></section>}
      <div className="grid2">
        <section className="card"><h3>Scope of work</h3>{p.scope.length ? <ul className="bullets">{p.scope.map((s, i) => <li key={i}>{s}</li>)}</ul> : <p className="muted">Not set.</p>}</section>
        <section className="card"><h3>Deliverables</h3>{p.deliverables.length ? <ul className="bullets">{p.deliverables.map((s, i) => <li key={i}>{s}</li>)}</ul> : <p className="muted">Not set.</p>}</section>
      </div>
      <section className="card">
        <h3>Milestones <span className="muted small">{done}/{p.milestones.length} done</span></h3>
        <div className="progress"><div style={{ width: `${pct}%` }} /></div>
        {p.milestones.length === 0 ? <p className="muted">No milestones. Use the AI Assistant to suggest a timeline.</p> : (
          <ul className="list">
            {p.milestones.map((m) => (
              <li key={m._id}>
                <label className="check big"><input type="checkbox" checked={m.done} onChange={() => toggle(m)} />
                  <span className={m.done ? 'struck' : ''}><b>{m.title}</b>{m.description && <span className="muted small block">{m.description}</span>}</span>
                </label>
                <span className="muted small">{fmtDate(m.dueDate)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="row gap">
        <Link className="btn" to="/quotations/new" state={{ prefill: { client: p.client?._id || '', project: p._id, title: p.title } }}>Create quotation</Link>
        <Link className="btn" to="/invoices/new" state={{ prefill: { client: p.client?._id || '', project: p._id, title: p.title } }}>Create invoice</Link>
      </div>
    </>
  );
}
