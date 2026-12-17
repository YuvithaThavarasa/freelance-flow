import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Clients from './pages/Clients.jsx';
import ClientDetail from './pages/ClientDetail.jsx';
import Projects from './pages/Projects.jsx';
import ProjectForm from './pages/ProjectForm.jsx';
import ProjectDetail from './pages/ProjectDetail.jsx';
import Documents from './pages/Documents.jsx';
import DocumentForm from './pages/DocumentForm.jsx';
import DocumentView from './pages/DocumentView.jsx';
import AIAssistant from './pages/AIAssistant.jsx';
import Plan from './pages/Plan.jsx';
import Settings from './pages/Settings.jsx';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center-screen"><div className="spinner" /></div>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user, loading } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Auth mode="login" />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Auth mode="register" />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/:id" element={<ClientDetail />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/new" element={<ProjectForm />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="projects/:id/edit" element={<ProjectForm />} />
        <Route path="quotations" element={<Documents type="quotations" />} />
        <Route path="quotations/new" element={<DocumentForm type="quotations" />} />
        <Route path="quotations/:id" element={<DocumentView type="quotations" />} />
        <Route path="quotations/:id/edit" element={<DocumentForm type="quotations" />} />
        <Route path="invoices" element={<Documents type="invoices" />} />
        <Route path="invoices/new" element={<DocumentForm type="invoices" />} />
        <Route path="invoices/:id" element={<DocumentView type="invoices" />} />
        <Route path="invoices/:id/edit" element={<DocumentForm type="invoices" />} />
        <Route path="ai" element={<AIAssistant />} />
        <Route path="plan" element={<Plan />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={loading ? null : <Navigate to="/" replace />} />
    </Routes>
  );
}
