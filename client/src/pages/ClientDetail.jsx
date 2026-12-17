import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Badge, Empty, PageHead, Spinner } from '../components/ui.jsx';
import { fmtDate, money } from '../utils.js';

export default function ClientDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/clients/${id}`).then((r) => setD(r.data)).catch((e) => setError(errMsg(e)));
  }, [id]);

  if (error) return <div className="alert error">{error}</div>;
  if (!d) return <Spinner />;
  const { client, projects, invoices, quotations } = d;
  const billed = invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + i.total, 0);

  return (
    <>
      <PageHead title={client.name} sub={[client.company, client.email, client.phone].filter(Boolean).join(' - ')}>
        <Link className="btn" to={`/ai?tool=email&client=${client._id}`}>Write email with AI</Link>
        <Link className="btn primary" to="/projects/new">New project</Link>
      </PageHead>
      <div className="stats">
        <div className="stat"><span>Status</span><Badge value={client.status} /></div>
        <div className="stat"><span>Projects</span><b>{projects.length}</b></div>
        <div className="stat"><span>Total paid</span><b>{money(billed, user.currency)}</b></div>
      </div>
      {client.notes && <div className="card"><h3>Notes</h3><p className="pre">{client.notes}</p></div>}
      <div className="grid2">
        <section className="card"><h3>Projects</h3>
          {projects.length === 0 ? <Empty title="No projects" /> : <ul className="list">{projects.map((p) => (
            <li key={p._id}><div><Link to={`/projects/${p._id}`}><b>{p.title}</b></Link><div className="muted small">Due {fmtDate(p.deadline)}</div></div><Badge value={p.status} /></li>))}</ul>}
        </section>
        <section className="card"><h3>Invoices & quotations</h3>
          {invoices.length + quotations.length === 0 ? <Empty title="Nothing billed yet" /> : <ul className="list">
            {invoices.map((i) => (<li key={i._id}><div><Link to={`/invoices/${i._id}`}><b>{i.number}</b></Link><div className="muted small">Invoice - {fmtDate(i.issueDate)}</div></div><div className="right"><b>{money(i.total, user.currency)}</b><div><Badge value={i.status} /></div></div></li>))}
            {quotations.map((q) => (<li key={q._id}><div><Link to={`/quotations/${q._id}`}><b>{q.number}</b></Link><div className="muted small">Quotation - {fmtDate(q.issueDate)}</div></div><div className="right"><b>{money(q.total, user.currency)}</b><div><Badge value={q.status} /></div></div></li>))}
          </ul>}
        </section>
      </div>
    </>
  );
}
