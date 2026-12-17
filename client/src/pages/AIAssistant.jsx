import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useToast } from '../toast.jsx';
import { Badge, Field, PageHead } from '../components/ui.jsx';
import { addDays, toInputDate } from '../utils.js';

const TOOLS = {
  proposal: { label: 'Project proposal', hint: 'Describe a client request. Get title, overview, scope, deliverables, milestones and proposal text.' },
  email: { label: 'Client email', hint: 'Draft a professional email in seconds.' },
  description: { label: 'Project description', hint: 'Turn rough notes into a client-ready description.' },
  summary: { label: 'Summarise requirements', hint: 'Paste a long brief and get key requirements, assumptions and questions to ask.' },
  timeline: { label: 'Timeline & milestones', hint: 'Get a realistic milestone plan for a project.' },
};

const EXAMPLE = 'I need to develop an e-commerce website for a clothing business with product management, shopping cart and payment integration.';

const copy = (text, toast) => navigator.clipboard?.writeText(text).then(() => toast('Copied to clipboard'), () => toast('Copy failed', 'error'));

function List({ title, items }) {
  if (!items?.length) return null;
  return <><h4>{title}</h4><ul className="bullets">{items.map((s, i) => <li key={i}>{s}</li>)}</ul></>;
}

function Milestones({ items }) {
  return (
    <ol className="timeline">
      {items.map((m, i) => (
        <li key={i}><b>{m.title}</b> <span className="muted small">~{m.durationDays} day{m.durationDays > 1 ? 's' : ''}</span>{m.description && <div className="muted">{m.description}</div>}</li>
      ))}
    </ol>
  );
}

export default function AIAssistant() {
  const toast = useToast();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const tool = TOOLS[params.get('tool')] ? params.get('tool') : 'proposal';
  const [status, setStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [text, setText] = useState('');
  const [budget, setBudget] = useState('');
  const [email, setEmail] = useState({ purpose: 'Project proposal follow-up', clientName: '', tone: 'professional and friendly', details: '' });
  const [result, setResult] = useState(null); // { kind, output, input }
  const [busy, setBusy] = useState(false);
  const [limitHit, setLimitHit] = useState(false);
  const [saveClient, setSaveClient] = useState('');
  const [saveProject, setSaveProject] = useState('');

  const refresh = useCallback(() => {
    api.get('/ai/status').then((r) => setStatus(r.data));
    api.get('/ai/history').then((r) => setHistory(r.data));
  }, []);

  useEffect(() => {
    refresh();
    api.get('/clients').then((r) => {
      setClients(r.data);
      const pre = params.get('client');
      const c = r.data.find((x) => x._id === pre);
      if (c) setEmail((e) => ({ ...e, clientName: c.name }));
    });
    api.get('/projects').then((r) => setProjects(r.data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh]);

  async function run(e) {
    e.preventDefault();
    setBusy(true); setLimitHit(false);
    try {
      const body = tool === 'email' ? email : { text, budget };
      const { data } = await api.post(`/ai/${tool}`, body);
      setResult({ kind: tool, output: data.output, demo: data.demo });
      setStatus((s) => ({ ...s, usage: data.usage }));
      refresh();
    } catch (err) {
      if (err.response?.data?.code === 'AI_LIMIT') setLimitHit(true);
      toast(errMsg(err), 'error');
    } finally { setBusy(false); }
  }

  function milestonesWithDates(ms) {
    let cursor = new Date();
    return ms.map((m) => { cursor = addDays(cursor, m.durationDays); return { title: m.title, description: m.description, dueDate: toInputDate(cursor), done: false }; });
  }

  async function createProject() {
    const o = result.output;
    const ms = milestonesWithDates(o.milestones);
    try {
      const { data } = await api.post('/projects', {
        title: o.title, client: saveClient || '', description: o.overview, status: 'proposal',
        startDate: toInputDate(new Date()), deadline: ms.length ? ms[ms.length - 1].dueDate : '',
        scope: o.scope, deliverables: o.deliverables, milestones: ms,
        budget: Number(budget.replace(/[^0-9.]/g, '')) || 0,
      });
      toast('Project created from AI proposal');
      nav(`/projects/${data._id}`);
    } catch (err) { toast(errMsg(err), 'error'); }
  }

  async function addTimelineToProject() {
    if (!saveProject) return toast('Choose a project first', 'error');
    try {
      const { data: p } = await api.get(`/projects/${saveProject}`);
      const existing = p.milestones.map((m) => ({ title: m.title, description: m.description, dueDate: m.dueDate, done: m.done, _id: m._id }));
      await api.put(`/projects/${saveProject}`, { milestones: [...existing, ...milestonesWithDates(result.output.milestones)] });
      toast('Milestones added to project');
      nav(`/projects/${saveProject}`);
    } catch (err) { toast(errMsg(err), 'error'); }
  }

  function openHistory(h) {
    setParams({ tool: h.kind });
    setResult({ kind: h.kind, output: h.output, demo: h.demo });
  }

  const o = result?.output;
  const u = status?.usage;

  return (
    <>
      <PageHead title="AI Assistant" sub="Your AI co-pilot for proposals, emails and planning.">
        {u && <div className="usage-chip">{u.limit === null ? 'Premium - unlimited AI' : `${u.remaining} of ${u.limit} free AI credits left`}</div>}
      </PageHead>

      <div className="tabs">
        {Object.entries(TOOLS).map(([k, t]) => (
          <button key={k} className={k === tool ? 'active' : ''} onClick={() => { setParams({ tool: k }); setResult(null); }}>{t.label}</button>
        ))}
      </div>

      <div className="ai-layout">
        <div>
          <form className="card form" onSubmit={run}>
            <p className="muted">{TOOLS[tool].hint}</p>
            {tool === 'email' ? (
              <>
                <div className="grid-form">
                  <Field label="Client"><input list="client-names" value={email.clientName} onChange={(e) => setEmail({ ...email, clientName: e.target.value })} placeholder="Client name" /></Field>
                  <Field label="Tone"><select value={email.tone} onChange={(e) => setEmail({ ...email, tone: e.target.value })}><option>professional and friendly</option><option>formal</option><option>casual and warm</option><option>firm but polite</option></select></Field>
                </div>
                <datalist id="client-names">{clients.map((c) => <option key={c._id} value={c.name} />)}</datalist>
                <Field label="Purpose"><input required value={email.purpose} onChange={(e) => setEmail({ ...email, purpose: e.target.value })} placeholder="e.g. Payment reminder, project update, send proposal" /></Field>
                <Field label="Key points to include"><textarea rows={5} value={email.details} onChange={(e) => setEmail({ ...email, details: e.target.value })} placeholder="e.g. Invoice INV-0003 for LKR 120 was due last week. Offer a payment link." /></Field>
              </>
            ) : (
              <>
                <Field label={tool === 'summary' ? 'Client brief / requirements' : 'Project details'}>
                  <textarea required rows={7} value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} placeholder={EXAMPLE} />
                </Field>
                {tool === 'proposal' && <Field label="Approximate budget (optional)"><input value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. 4500" /></Field>}
                <button type="button" className="link-btn" onClick={() => setText(EXAMPLE)}>Use example prompt</button>
              </>
            )}
            <div className="row end gap">
              {limitHit && <Link to="/plan" className="btn">Upgrade to Premium</Link>}
              <button className="btn primary" disabled={busy}>{busy ? 'Generating...' : 'Generate with AI'}</button>
            </div>
          </form>

          {busy && <div className="card"><div className="skeleton" /><div className="skeleton short" /><div className="skeleton" /></div>}

          {o && !busy && (
            <div className="card result">
              <div className="row between">
                <h3>Result {result.demo && <span className="badge b-draft">demo</span>}</h3>
                <span className="muted small">Review and edit before sending - AI can make mistakes.</span>
              </div>

              {result.kind === 'email' && (
                <>
                  <p><b>Subject:</b> {o.subject}</p>
                  <pre className="out">{o.body}</pre>
                  <div className="row gap"><button className="btn" onClick={() => copy(`Subject: ${o.subject}\n\n${o.body}`, toast)}>Copy email</button>
                    <a className="btn" href={`mailto:?subject=${encodeURIComponent(o.subject)}&body=${encodeURIComponent(o.body)}`}>Open in mail app</a></div>
                </>
              )}

              {result.kind === 'description' && (
                <>
                  <h2>{o.title}</h2>
                  <p className="pre">{o.description}</p>
                  <button className="btn" onClick={() => copy(`${o.title}\n\n${o.description}`, toast)}>Copy</button>
                </>
              )}

              {result.kind === 'summary' && (
                <>
                  <p>{o.summary}</p>
                  <List title="Key requirements" items={o.keyRequirements} />
                  <List title="Assumptions" items={o.assumptions} />
                  <List title="Questions to ask the client" items={o.clarifyingQuestions} />
                  <button className="btn" onClick={() => copy(`${o.summary}\n\nKey requirements:\n- ${o.keyRequirements.join('\n- ')}\n\nQuestions:\n- ${o.clarifyingQuestions.join('\n- ')}`, toast)}>Copy</button>
                </>
              )}

              {result.kind === 'timeline' && (
                <>
                  <p><b>Estimated duration:</b> {o.totalWeeks} weeks</p>
                  <Milestones items={o.milestones} />
                  <div className="save-box">
                    <select value={saveProject} onChange={(e) => setSaveProject(e.target.value)}><option value="">Add milestones to project...</option>{projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}</select>
                    <button className="btn primary" onClick={addTimelineToProject}>Add to project</button>
                  </div>
                </>
              )}

              {result.kind === 'proposal' && (
                <>
                  <h2>{o.title}</h2>
                  <p className="muted">Estimated duration: {o.estimatedWeeks} weeks</p>
                  <h4>Project overview</h4><p>{o.overview}</p>
                  <List title="Scope of work" items={o.scope} />
                  <List title="Deliverables" items={o.deliverables} />
                  <h4>Estimated milestones</h4><Milestones items={o.milestones} />
                  <h4>Proposal content</h4><pre className="out">{o.proposalContent}</pre>
                  <div className="row gap"><button className="btn" onClick={() => copy(o.proposalContent, toast)}>Copy proposal</button></div>
                  <div className="save-box">
                    <select value={saveClient} onChange={(e) => setSaveClient(e.target.value)}><option value="">Client (optional)...</option>{clients.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
                    <button className="btn primary" onClick={createProject}>Create project from this</button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <aside className="card history">
          <h3>Recent generations</h3>
          {history.length === 0 ? <p className="muted small">Nothing yet.</p> : (
            <ul className="list">
              {history.map((h) => (
                <li key={h._id}><button className="link-btn left" onClick={() => openHistory(h)}>
                  <Badge value={h.kind} /> <span className="small">{(h.input?.text || h.input?.purpose || h.input?.details || '').slice(0, 48) || '-'}</span></button></li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </>
  );
}
