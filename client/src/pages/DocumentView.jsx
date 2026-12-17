import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../toast.jsx';
import { Badge, Spinner } from '../components/ui.jsx';
import { DOC } from './Documents.jsx';
import { fmtDate, money } from '../utils.js';

export default function DocumentView({ type }) {
  const cfg = DOC[type];
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [d, setD] = useState(null);

  useEffect(() => {
    api.get(`/${type}/${id}`).then((r) => setD(r.data)).catch((e) => toast(errMsg(e), 'error'));
  }, [id, type, toast]);

  if (!d) return <Spinner />;
  const cur = user.currency;

  return (
    <>
      <div className="row between no-print">
        <Link to={`/${type}`} className="btn ghost">&larr; Back</Link>
        <div className="row gap">
          <Link to={`/${type}/${id}/edit`} className="btn">Edit</Link>
          <button className="btn primary" onClick={() => window.print()}>Print / Save as PDF</button>
        </div>
      </div>
      <div className="paper">
        <div className="paper-head">
          <div>
            <h2>{user.businessName || user.name}</h2>
            <div className="muted pre">{[user.name, user.email, user.phone, user.address].filter(Boolean).join('\n')}</div>
          </div>
          <div className="right">
            <h1>{cfg.label.toUpperCase()}</h1>
            <b>{d.number}</b>
            <div className="no-print"><Badge value={d.status} /></div>
            <div className="print-only">Status: {d.status}</div>
          </div>
        </div>
        <div className="paper-meta">
          <div><span className="muted">Bill to</span><b>{d.client?.name}</b>{d.client?.company && <div>{d.client.company}</div>}<div className="muted">{d.client?.email}</div><div className="muted">{d.client?.address}</div></div>
          <div className="right">
            <div><span className="muted">Issued: </span>{fmtDate(d.issueDate)}</div>
            <div><span className="muted">{cfg.dateLabel}: </span>{fmtDate(d[cfg.dateKey])}</div>
            {d.paidAt && <div><span className="muted">Paid: </span>{fmtDate(d.paidAt)}</div>}
            {d.project && <div><span className="muted">Project: </span>{d.project.title}</div>}
          </div>
        </div>
        {d.title && <h3>{d.title}</h3>}
        <table className="paper-table">
          <thead><tr><th>Description</th><th className="r">Qty</th><th className="r">Unit price</th><th className="r">Amount</th></tr></thead>
          <tbody>{d.items.map((i, x) => <tr key={x}><td>{i.description}</td><td className="r">{i.quantity}</td><td className="r">{money(i.unitPrice, cur)}</td><td className="r">{money(i.quantity * i.unitPrice, cur)}</td></tr>)}</tbody>
        </table>
        <div className="totals paper-totals">
          <div><span>Subtotal</span><b>{money(d.subtotal, cur)}</b></div>
          {d.discount > 0 && <div><span>Discount</span><b>-{money(d.discount, cur)}</b></div>}
          {d.taxRate > 0 && <div><span>Tax ({d.taxRate}%)</span><b>{money(d.taxAmount, cur)}</b></div>}
          <div className="grand"><span>Total</span><b>{money(d.total, cur)}</b></div>
        </div>
        {d.notes && <div className="paper-notes"><span className="muted">Notes</span><p className="pre">{d.notes}</p></div>}
      </div>
    </>
  );
}
