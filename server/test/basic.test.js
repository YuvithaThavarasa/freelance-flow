// Run with:  npm test   (no database needed)
import test from 'node:test';
import assert from 'node:assert/strict';
process.env.JWT_SECRET = 'test-secret-test-secret';
process.env.NODE_ENV = 'test';
delete process.env.GEMINI_API_KEY; // force demo mode

const { computeTotals } = await import('../src/models/Document.js');
const { generate, KINDS } = await import('../src/services/ai.js');
const { getUsage } = await import('../src/services/quota.js');
const { createApp } = await import('../src/app.js');

test('computeTotals applies discount then tax and rounds', () => {
  const t = computeTotals([{ quantity: 2, unitPrice: 100 }, { quantity: 1, unitPrice: 50.5 }], 10, 20);
  assert.equal(t.subtotal, 250.5);
  assert.equal(t.taxAmount, 23.05);
  assert.equal(t.total, 253.55);
});

test('AI demo mode returns well-formed output for every tool', async () => {
  const user = { name: 'Test User' };
  for (const kind of KINDS) {
    const { output, demo } = await generate(kind, { text: 'Build an online store', purpose: 'Follow up', clientName: 'Sam' }, user);
    assert.equal(demo, true);
    assert.ok(Object.keys(output).length > 0, kind);
  }
  const p = (await generate('proposal', { text: 'Build an online store' }, user)).output;
  assert.ok(p.milestones.length >= 3 && p.scope.length && p.deliverables.length && p.proposalContent);
});

test('free quota math', () => {
  const month = new Date().toISOString().slice(0, 7);
  process.env.FREE_AI_LIMIT = '10';
  assert.equal(getUsage({ plan: 'free', aiUsage: { month, count: 4 } }).remaining, 6);
  assert.equal(getUsage({ plan: 'free', aiUsage: { month: '2000-01', count: 99 } }).remaining, 10);
  assert.equal(getUsage({ plan: 'premium', aiUsage: { month, count: 99 } }).limit, null);
});

test('HTTP: health ok, protected routes need a token, unknown api route 404', async () => {
  const server = createApp().listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.equal((await fetch(`${base}/api/health`)).status, 200);
    for (const p of ['clients', 'projects', 'quotations', 'invoices', 'dashboard', 'ai/status', 'plan'])
      assert.equal((await fetch(`${base}/api/${p}`)).status, 401, p);
    assert.equal((await fetch(`${base}/api/nope`)).status, 404);
    const bad = await fetch(`${base}/api/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'x', email: 'bad', password: '12345678' }) });
    assert.equal(bad.status, 400);
  } finally {
    server.close();
  }
});
