import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useToast } from '../toast.jsx';
import { Badge, Empty, Field, Modal, PageHead, Spinner, confirmDelete } from '../components/ui.jsx';

const blank = { name: '', company: '', email: '', phone: '', address: '', notes: '', status: 'active' };

export default function Clients() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.get('/clients', { params: { q, status } }).then((r) => setList(r.data)).catch((e) => toast(errMsg(e), 'error'));
  }, [q, status, toast]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing._id) await api.put(`/clients/${editing._id}`, editing);
      else await api.post('/clients', editing);
      toast('Client saved');
      setEditing(null);
      load();
    } catch (err) {
      toast(errMsg(err), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function remove(c) {
    if (!confirmDelete('client')) return;
    try {
      await api.delete(`/clients/${c._id}`);
      toast('Client deleted');
      load();
    } catch (err) {
      toast(errMsg(err), 'error');
    }
  }

  const set = (k) => (e) => setEditing({ ...editing, [k]: e.target.value });

  return (
    <>
      <PageHead title="Clients" sub="Everyone you work with, in one place.">
        <button className="btn primary" onClick={() => setEditing({ ...blank })}>+ New client</button>
      </PageHead>
      <div className="toolbar">
        <input placeholder="Search name, company or email..." value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option><option value="lead">Lead</option><option value="active">Active</option><option value="inactive">Inactive</option>
        </select>
      </div>

      {!list ? <Spinner /> : list.length === 0 ? (
        <Empty title="No clients found" text="Add your first client to start creating projects and invoices." action={<button className="btn primary" onClick={() => setEditing({ ...blank })}>Add client</button>} />
      ) : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Company</th><th>Email</th><th>Phone</th><th>Status</th><th /></tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c._id}>
                  <td><Link to={`/clients/${c._id}`}><b>{c.name}</b></Link></td>
                  <td>{c.company || '-'}</td><td>{c.email || '-'}</td><td>{c.phone || '-'}</td>
                  <td><Badge value={c.status} /></td>
                  <td className="actions">
                    <button className="btn ghost small" onClick={() => setEditing(c)}>Edit</button>
                    <button className="btn ghost small danger" onClick={() => remove(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal title={editing._id ? 'Edit client' : 'New client'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="form">
            <div className="grid-form">
              <Field label="Name *"><input required value={editing.name} onChange={set('name')} /></Field>
              <Field label="Company"><input value={editing.company} onChange={set('company')} /></Field>
              <Field label="Email"><input type="email" value={editing.email} onChange={set('email')} /></Field>
              <Field label="Phone"><input value={editing.phone} onChange={set('phone')} /></Field>
              <Field label="Status">
                <select value={editing.status} onChange={set('status')}><option value="lead">Lead</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
              </Field>
              <Field label="Address"><input value={editing.address} onChange={set('address')} /></Field>
            </div>
            <Field label="Notes"><textarea rows={3} value={editing.notes} onChange={set('notes')} /></Field>
            <div className="row end gap"><button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button><button className="btn primary" disabled={busy}>Save client</button></div>
          </form>
        </Modal>
      )}
    </>
  );
}
