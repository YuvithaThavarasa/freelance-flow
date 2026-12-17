import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

const NAV = [
  ['/', 'Dashboard', true],
  ['/clients', 'Clients'],
  ['/projects', 'Projects'],
  ['/quotations', 'Quotations'],
  ['/invoices', 'Invoices'],
  ['/ai', 'AI Assistant'],
  ['/plan', 'Plan & Billing'],
];

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand"><span className="logo">F</span> FreelanceFlow <b></b></div>
        <nav onClick={() => setOpen(false)}>
          {NAV.map(([to, label, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <div className="who" onClick={() => { nav('/settings'); setOpen(false); }}>
            <div className="avatar">{user.name[0].toUpperCase()}</div>
            <div>
              <div className="who-name">{user.name}</div>
              <span className={`badge b-${user.plan}`}>{user.plan}</span>
            </div>
          </div>
          <button className="btn ghost small" onClick={() => { logout(); nav('/login'); }}>Log out</button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu" onClick={() => setOpen((o) => !o)} aria-label="Menu">=</button>
          <span className="brand-sm">FreelanceFlow </span>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
