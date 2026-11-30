import { BrowserRouter, HashRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import RequireRole from './components/RequireRole';
import { AuthProvider } from './context/AuthContext';
import AccountPage from './pages/AccountPage';
import AdminPage from './pages/AdminPage';
import AdvisorPage from './pages/AdvisorPage';
import AuthPage from './pages/AuthPage';
import Landing from './pages/Landing';
import { LegalPage, PrivacyPage } from './pages/LegalPage';
import NotFound from './pages/NotFound';
import PerfumePage from './pages/PerfumePage';
import ResultsPage from './pages/ResultsPage';
import SearchPage from './pages/SearchPage';

// browser (défaut), hash (hébergement statique) ou memory (page embarquée, ex. démo publiée)
const ROUTERS = { browser: BrowserRouter, hash: HashRouter, memory: MemoryRouter } as const;
const Router = ROUTERS[(import.meta.env.VITE_ROUTER as keyof typeof ROUTERS) ?? 'browser'] ?? BrowserRouter;

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Landing />} />
            <Route path="recherche" element={<SearchPage />} />
            <Route path="resultats" element={<ResultsPage />} />
            <Route path="parfum/:id" element={<PerfumePage />} />
            <Route path="connexion" element={<AuthPage key="signin" initialMode="signin" />} />
            <Route path="inscription" element={<AuthPage key="signup" initialMode="signup" />} />
            <Route path="conseilleres" element={<AuthPage key="advisor" initialMode="advisor" />} />
            <Route path="compte" element={<RequireRole><AccountPage /></RequireRole>} />
            <Route path="conseillere" element={<RequireRole><AdvisorPage /></RequireRole>} />
            <Route path="admin" element={<RequireRole roles={['admin']}><AdminPage /></RequireRole>} />
            <Route path="mentions-legales" element={<LegalPage />} />
            <Route path="confidentialite" element={<PrivacyPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}
