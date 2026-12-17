import { useState } from 'react';
import api, { errMsg } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../toast.jsx';
import { Field, PageHead } from '../components/ui.jsx';
import { CURRENCIES } from '../utils.js';

export default function Settings() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name, profession: user.profession, businessName: user.businessName, phone: user.phone, address: user.address, currency: user.currency });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function saveProfile(e) {
    e.preventDefault();
    try { const { data } = await api.put('/auth/me', form); setUser(data.user); toast('Profile updated'); } catch (err) { toast(errMsg(err), 'error'); }
  }
  async function savePw(e) {
    e.preventDefault();
    try { await api.put('/auth/password', pw); setPw({ currentPassword: '', newPassword: '' }); toast('Password changed'); } catch (err) { toast(errMsg(err), 'error'); }
  }

  return (
    <>
      <PageHead title="Settings" sub="These details appear on your quotations and invoices." />
      <form className="card form" onSubmit={saveProfile}>
        <h3>Profile & business</h3>
        <div className="grid-form">
          <Field label="Full name"><input required value={form.name} onChange={set('name')} /></Field>
          <Field label="Email"><input value={user.email} disabled /></Field>
          <Field label="Profession"><input value={form.profession} onChange={set('profession')} /></Field>
          <Field label="Business name"><input value={form.businessName} onChange={set('businessName')} /></Field>
          <Field label="Phone"><input value={form.phone} onChange={set('phone')} /></Field>
          <Field label="Currency"><select value={form.currency} onChange={set('currency')}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        </div>
        <Field label="Business address"><textarea rows={2} value={form.address} onChange={set('address')} /></Field>
        <div className="row end"><button className="btn primary">Save changes</button></div>
      </form>
      <form className="card form" onSubmit={savePw}>
        <h3>Change password</h3>
        <div className="grid-form">
          <Field label="Current password"><input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" /></Field>
          <Field label="New password"><input type="password" required minLength={8} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" /></Field>
        </div>
        <div className="row end"><button className="btn">Update password</button></div>
      </form>
    </>
  );
}
