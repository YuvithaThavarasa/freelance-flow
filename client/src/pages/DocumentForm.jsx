import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../toast.jsx';
import { Field, PageHead, Spinner } from '../components/ui.jsx';
import LineItems from '../components/LineItems.jsx';
import { DOC } from './Documents.jsx';
import { addDays, money, toInputDate } from '../utils.js';

export default function DocumentForm({ type }) {
  const cfg = DOC[type];
  const { id } = useParams();
  const { state } = useLocation();
  const { user } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(
    id ? null : {
      client: '', project: '', title: '', status: 'draft', notes: '', taxRate: 0, discount: 0,
      issueDate: toInputDate(new Date()),
      [cfg.dateKey]: toInputDate(addDays(new Date(), type === 'quotations' ? 30 : 14)),
      items: [{ description: '', quantity: 1, unitPrice: 0 }],
      ...(state?.prefill || {}),
    }
  );

  useEffect(() => {
    api.get('/clients').then((r) => setClients(r.data));
    api.get('/projects').then((r) => setProjects(r.data));
    if (id)
      api.get(`/${type}/${id}`).then((r) => {
        const d = r.data;
        setForm({ ...d, client: d.client?._id || '', project: d.project?._id || '', issueDate: toInputDate(d.issueDate), [cfg.dateKey]: toInputDate(d[cfg.dateKey]) });
      }).catch((e) => toast(errMsg(e), 'error'));
  }, [id, type, cfg.dateKey, toast]);

  if (!form) return <Spinner />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const subtotal = form.items.reduce((s, i) => s + (+i.quantity || 0) * (+i.unitPrice || 0), 0);
  const after = Math.max(subtotal - (+form.discount || 0), 0);
  const tax = after * ((+form.taxRate || 0) / 100);

  async function save(e) {
    e.preventDefault();
    if (!form.client) return toast('Please select a client', 'error');
    setBusy(true);
    try {
      const payload = { ...form, taxRate: +form.taxRate || 0, discount: +form.discount || 0 };
      const { data } = id ? await api.put(`/${type}/${id}`, payload) : await api.post(`/${type}`, payload);
      toast(`${cfg.label} saved (${data.number})`);
      nav(`/${type}/${data._id}`);
    } catch (err) {
      toast(errMsg(err), 'error');
      setBusy(false);
    }
  }

  const clientProjects = projects.filter((p) => !form.client || p.client?._id === form.client);

  return (
    <>
      <PageHead title={`${id ? 'Edit' : 'New'} ${cfg.label.toLowerCase()}${form.number ? ` ${form.number}` : ''}`} />
      <form className="card form" onSubmit={save}>
        <div className="grid-form">
          <Field label="Client *">
            <select required value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value, project: '' })}>
              <option value="">- Select client -</option>{clients.map((c) => <option key={c._id} value={c._id}>{c.name}{c.company ? ` (${c.company})` : ''}</option>)}
            </select>
          </Field>
          <Field label="Project">
            <select value={form.project} onChange={set('project')}><option value="">- None -</option>{clientProjects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}</select>
          </Field>
          <Field label="Title"><input value={form.title} onChange={set('title')} placeholder="e.g. Website redesign" /></Field>
          <Field label="Status"><select value={form.status} onChange={set('status')}>{cfg.statuses.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Issue date"><input type="date" value={form.issueDate} onChange={set('issueDate')} /></Field>
          <Field label={cfg.dateLabel + (type === 'invoices' ? ' date *' : '')}><input type="date" required={type === 'invoices'} value={form[cfg.dateKey] || ''} onChange={set(cfg.dateKey)} /></Field>
        </div>
        <h3>Line items</h3>
        <LineItems items={form.items} currency={user.currency} onChange={(items) => setForm({ ...form, items })} />
        <div className="totals-box">
          <div className="grid-form small-form">
            <Field label="Discount (amount)"><input type="number" min="0" step="any" value={form.discount} onChange={set('discount')} /></Field>
            <Field label="Tax rate (%)"><input type="number" min="0" max="100" step="any" value={form.taxRate} onChange={set('taxRate')} /></Field>
          </div>
          <div className="totals">
            <div><span>Subtotal</span><b>{money(subtotal, user.currency)}</b></div>
            {+form.discount > 0 && <div><span>Discount</span><b>-{money(+form.discount, user.currency)}</b></div>}
            {+form.taxRate > 0 && <div><span>Tax ({form.taxRate}%)</span><b>{money(tax, user.currency)}</b></div>}
            <div className="grand"><span>Total</span><b>{money(after + tax, user.currency)}</b></div>
          </div>
        </div>
        <Field label="Notes / payment terms"><textarea rows={3} value={form.notes} onChange={set('notes')} /></Field>
        <div className="row end gap"><button type="button" className="btn" onClick={() => nav(-1)}>Cancel</button><button className="btn primary" disabled={busy}>Save {cfg.label.toLowerCase()}</button></div>
      </form>
    </>
  );
}
