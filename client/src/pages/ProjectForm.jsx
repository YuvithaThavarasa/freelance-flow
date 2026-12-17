import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useToast } from '../toast.jsx';
import { Field, PageHead, Spinner } from '../components/ui.jsx';
import { STATUSES } from './Projects.jsx';
import { toInputDate } from '../utils.js';

const blank = { title: '', client: '', description: '', status: 'proposal', budget: 0, startDate: '', deadline: '', scope: [], deliverables: [], milestones: [] };

export default function ProjectForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { state } = useLocation();
  const [form, setForm] = useState(id ? null : { ...blank, ...(state?.prefill || {}) });
  const [clients, setClients] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/clients').then((r) => setClients(r.data));
    if (id)
      api.get(`/projects/${id}`).then((r) => {
        const p = r.data;
        setForm({ ...p, client: p.client?._id || '', startDate: toInputDate(p.startDate), deadline: toInputDate(p.deadline), milestones: p.milestones.map((m) => ({ ...m, dueDate: toInputDate(m.dueDate) })) });
      }).catch((e) => toast(errMsg(e), 'error'));
  }, [id, toast]);

  if (!form) return <Spinner />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setList = (k) => (e) => setForm({ ...form, [k]: e.target.value.split('\n') });
  const setMs = (i, patch) => setForm({ ...form, milestones: form.milestones.map((m, x) => (x === i ? { ...m, ...patch } : m)) });

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...form, budget: Number(form.budget) || 0 };
      const { data } = id ? await api.put(`/projects/${id}`, payload) : await api.post('/projects', payload);
      toast('Project saved');
      nav(`/projects/${data._id}`);
    } catch (err) {
      toast(errMsg(err), 'error');
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title={id ? 'Edit project' : 'New project'} />
      <form className="card form" onSubmit={save}>
        <div className="grid-form">
          <Field label="Title *"><input required value={form.title} onChange={set('title')} /></Field>
          <Field label="Client">
            <select value={form.client} onChange={set('client')}><option value="">- None -</option>{clients.map((c) => <option key={c._id} value={c._id}>{c.name}{c.company ? ` (${c.company})` : ''}</option>)}</select>
          </Field>
          <Field label="Status"><select value={form.status} onChange={set('status')}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Budget"><input type="number" min="0" step="any" value={form.budget} onChange={set('budget')} /></Field>
          <Field label="Start date"><input type="date" value={form.startDate} onChange={set('startDate')} /></Field>
          <Field label="Deadline"><input type="date" value={form.deadline} onChange={set('deadline')} /></Field>
        </div>
        <Field label="Description"><textarea rows={4} value={form.description} onChange={set('description')} /></Field>
        <div className="grid-form">
          <Field label="Scope of work" hint="One item per line"><textarea rows={5} value={form.scope.join('\n')} onChange={setList('scope')} /></Field>
          <Field label="Deliverables" hint="One item per line"><textarea rows={5} value={form.deliverables.join('\n')} onChange={setList('deliverables')} /></Field>
        </div>
        <h3>Milestones</h3>
        {form.milestones.map((m, i) => (
          <div className="ms-row" key={i}>
            <input placeholder="Milestone title" value={m.title} onChange={(e) => setMs(i, { title: e.target.value })} />
            <input type="date" value={m.dueDate || ''} onChange={(e) => setMs(i, { dueDate: e.target.value })} />
            <label className="check"><input type="checkbox" checked={!!m.done} onChange={(e) => setMs(i, { done: e.target.checked })} /> Done</label>
            <button type="button" className="icon-btn" aria-label="Remove milestone" onClick={() => setForm({ ...form, milestones: form.milestones.filter((_, x) => x !== i) })}>x</button>
          </div>
        ))}
        <button type="button" className="btn ghost small" onClick={() => setForm({ ...form, milestones: [...form.milestones, { title: '', dueDate: '', done: false }] })}>+ Add milestone</button>
        <div className="row end gap"><button type="button" className="btn" onClick={() => nav(-1)}>Cancel</button><button className="btn primary" disabled={busy}>Save project</button></div>
      </form>
    </>
  );
}
