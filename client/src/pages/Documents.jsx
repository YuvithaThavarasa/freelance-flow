import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../toast.jsx';
import { Badge, Empty, PageHead, Spinner, confirmDelete } from '../components/ui.jsx';
import { fmtDate, money } from '../utils.js';

export const DOC = {
  quotations: { label: 'Quotation', plural: 'Quotations', statuses: ['draft', 'sent', 'accepted', 'rejected'], dateKey: 'validUntil', dateLabel: 'Valid until' },
  invoices: { label: 'Invoice', plural: 'Invoices', statuses: ['draft', 'sent', 'paid', 'overdue'], dateKey: 'dueDate', dateLabel: 'Due' },
};

export default function Documents({ type }) {
  const cfg = DOC[type];
  const { user } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [list, setList] = useState(null);
  const [status, setStatus] = useState('');

  const load = useCallback(() => {
    setList(null);
    api.get(`/${type}`, { params: { status } }).then((r) => setList(r.data)).catch((e) => toast(errMsg(e), 'error'));
  }, [type, status, toast]);
  useEffect(load, [load]);

  async function changeStatus(d, s) {
    try {
      const { data } = await api.patch(`/${type}/${d._id}/status`, { status: s });
      setList((l) => l.map((x) => (x._id === d._id ? data : x)));
    } catch (e) { toast(errMsg(e), 'error'); }
  }
  async function remove(d) {
    if (!confirmDelete(cfg.label.toLowerCase())) return;
    try { await api.delete(`/${type}/${d._id}`); toast('Deleted'); load(); } catch (e) { toast(errMsg(e), 'error'); }
  }
  async function convert(d) {
    try {
      const { data } = await api.post(`/quotations/${d._id}/convert`);
      toast('Invoice created from quotation');
      nav(`/invoices/${data._id}/edit`);
    } catch (e) { toast(errMsg(e), 'error'); }
  }

  const total = (list || []).reduce((s, d) => s + d.total, 0);

  return (
    <>
      <PageHead title={cfg.plural} sub={list ? `${list.length} total - ${money(total, user.currency)}` : ''}>
        <Link to={`/${type}/new`} className="btn primary">+ New {cfg.label.toLowerCase()}</Link>
      </PageHead>
      <div className="toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>{cfg.statuses.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {!list ? <Spinner /> : list.length === 0 ? (
        <Empty title={`No ${cfg.plural.toLowerCase()} yet`} action={<Link className="btn primary" to={`/${type}/new`}>Create {cfg.label.toLowerCase()}</Link>} />
      ) : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Number</th><th>Client</th><th>Title</th><th>Total</th><th>{cfg.dateLabel}</th><th>Status</th><th /></tr></thead>
            <tbody>
              {list.map((d) => (
                <tr key={d._id}>
                  <td><Link to={`/${type}/${d._id}`}><b>{d.number}</b></Link></td>
                  <td>{d.client?.name}</td><td>{d.title || '-'}</td>
                  <td><b>{money(d.total, user.currency)}</b></td>
                  <td>{fmtDate(d[cfg.dateKey])}</td>
                  <td>
                    <select className={`status-select b-${d.status}`} value={d.status} onChange={(e) => changeStatus(d, e.target.value)}>
                      {cfg.statuses.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="actions">
                    {type === 'quotations' && !d.invoice && <button className="btn ghost small" onClick={() => convert(d)}>To invoice</button>}
                    {type === 'quotations' && d.invoice && <Link className="btn ghost small" to={`/invoices/${d.invoice}`}>Invoice</Link>}
                    <Link className="btn ghost small" to={`/${type}/${d._id}/edit`}>Edit</Link>
                    <button className="btn ghost small danger" onClick={() => remove(d)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
