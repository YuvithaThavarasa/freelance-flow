import { useEffect, useState } from 'react';
import api, { errMsg } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../toast.jsx';
import { PageHead } from '../components/ui.jsx';

export default function Plan() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [usage, setUsage] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get('/plan').then((r) => setUsage(r.data)); }, []);

  async function change(path, msg) {
    setBusy(true);
    try {
      const { data } = await api.post(path);
      setUser(data.user); setUsage(data.usage); toast(msg);
    } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); }
  }

  const premium = user.plan === 'premium';
  const pct = usage?.limit ? Math.min((usage.used / usage.limit) * 100, 100) : 0;

  return (
    <>
      <PageHead title="Plan & billing" sub="Start free. Upgrade when AI becomes part of your daily workflow." />
      {usage && (
        <section className="card">
          <h3>AI usage this month</h3>
          {premium ? <p>Unlimited AI generations on Premium. You've used <b>{usage.used}</b> this month.</p> : (
            <>
              <div className="progress"><div style={{ width: `${pct}%` }} className={pct >= 100 ? 'full' : ''} /></div>
              <p className="muted">{usage.used} of {usage.limit} free generations used - {usage.remaining} left. Resets on the 1st of each month.</p>
            </>
          )}
        </section>
      )}
      <div className="plans">
        <div className={`card plan ${!premium ? 'current' : ''}`}>
          <h3>Free</h3><div className="price">LKR 0<small>/month</small></div>
          <ul className="bullets">
            <li>Unlimited clients & projects</li><li>Quotations and invoices (print / PDF)</li><li>Dashboard & deadline tracking</li><li>50 AI generations / month</li>
          </ul>
          {premium ? <button className="btn block" disabled={busy} onClick={() => change('/plan/downgrade', 'Switched to Free')}>Switch to Free</button> : <button className="btn block" disabled>Current plan</button>}
        </div>
        <div className={`card plan featured ${premium ? 'current' : ''}`}>
          <span className="ribbon">Most popular</span>
          <h3>Premium</h3><div className="price">LKR 2990<small>/month</small></div>
          <ul className="bullets">
            <li>Everything in Free</li><li><b>Unlimited</b> AI proposals, emails, summaries & timelines</li><li>Priority AI processing</li><li>Early access to new AI features</li>
          </ul>
          {premium ? <button className="btn block" disabled>Current plan</button> : <button className="btn primary block" disabled={busy} onClick={() => change('/plan/upgrade', 'Welcome to Premium!')}>Upgrade (demo)</button>}
        </div>
      </div>
    </>
  );
}
