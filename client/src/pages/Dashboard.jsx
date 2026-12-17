import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Badge, Empty, PageHead, Spinner } from '../components/ui.jsx';
import { fmtDate, money, daysFromNow } from '../utils.js';

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard').then((r) => setD(r.data)).catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <div className="alert error">{error}</div>;
  if (!d) return <Spinner />;
  const cur = user.currency;
  const max = Math.max(...d.revenueByMonth.map((m) => m.total), 1);

  return (
    <>
      <PageHead title={`Hello, ${user.name.split(' ')[0]}`} sub="Here is how your freelance business looks today.">
        <Link to="/ai" className="btn primary">Ask AI</Link>
        <Link to="/projects/new" className="btn">New project</Link>
      </PageHead>

      <div className="stats">
        <div className="stat"><span>Revenue collected</span><b>{money(d.money.paid, cur)}</b></div>
        <div className="stat"><span>Outstanding</span><b>{money(d.money.outstanding, cur)}</b></div>
        <div className={`stat ${d.counts.overdueInvoices ? 'warn' : ''}`}><span>Overdue invoices</span><b>{d.counts.overdueInvoices}</b><small>{money(d.money.overdue, cur)}</small></div>
        <div className="stat"><span>Active projects</span><b>{d.counts.activeProjects}</b></div>
        <div className="stat"><span>Clients</span><b>{d.counts.clients}</b></div>
        <div className="stat"><span>Open quotations</span><b>{d.counts.openQuotations}</b></div>
      </div>

      <div className="grid2">
        <section className="card">
          <h3>Revenue - last 6 months</h3>
          <div className="bars">
            {d.revenueByMonth.map((m) => (
              <div className="bar-col" key={m.label} title={money(m.total, cur)}>
                <div className="bar-val">{m.total ? money(m.total, cur).replace(/\.00$/, '') : ''}</div>
                <div className="bar" style={{ height: `${Math.max((m.total / max) * 100, m.total ? 4 : 1)}%` }} />
                <div className="bar-label">{m.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <h3>Upcoming deadlines <span className="muted small">(next 30 days)</span></h3>
          {d.upcomingDeadlines.length === 0 ? (
            <Empty title="Nothing due soon" text="Add deadlines to your projects and milestones to see them here." />
          ) : (
            <ul className="list">
              {d.upcomingDeadlines.map((x, i) => {
                const n = daysFromNow(x.date);
                return (
                  <li key={i}>
                    <div>
                      <Link to={`/projects/${x.id}`}><b>{x.title}</b></Link>
                      <div className="muted small">{x.type === 'milestone' ? `Milestone - ${x.sub}` : `Project${x.sub ? ` - ${x.sub}` : ''}`}</div>
                    </div>
                    <div className={`due ${x.overdue ? 'late' : n <= 3 ? 'soon' : ''}`}>
                      {fmtDate(x.date)}<small>{x.overdue ? `${Math.abs(n)}d overdue` : n === 0 ? 'today' : `in ${n}d`}</small>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="grid2">
        <section className="card">
          <h3>Recent invoices</h3>
          {d.recentInvoices.length === 0 ? (
            <Empty title="No invoices yet" action={<Link to="/invoices/new" className="btn small">Create invoice</Link>} />
          ) : (
            <ul className="list">
              {d.recentInvoices.map((i) => (
                <li key={i._id}>
                  <div><Link to={`/invoices/${i._id}`}><b>{i.number}</b></Link><div className="muted small">{i.client?.name}</div></div>
                  <div className="right"><b>{money(i.total, cur)}</b><div><Badge value={i.status} /></div></div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h3>Projects by status</h3>
          {d.projectsByStatus.length === 0 ? (
            <Empty title="No projects yet" action={<Link to="/projects/new" className="btn small">Create project</Link>} />
          ) : (
            <ul className="list">
              {d.projectsByStatus.map((p) => (
                <li key={p.status}><Badge value={p.status} /><b>{p.count}</b></li>
              ))}
            </ul>
          )}
          <div className="tip">Tip: describe a new job to the AI and it will generate the proposal, scope and milestones for you.</div>
        </section>
      </div>
    </>
  );
}
