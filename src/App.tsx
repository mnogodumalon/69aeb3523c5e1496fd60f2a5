import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import AnmeldungPage from '@/pages/AnmeldungPage';
import SkatespotsPage from '@/pages/SkatespotsPage';
import TreffenPage from '@/pages/TreffenPage';

export default function App() {
  return (
    <HashRouter>
      <ActionsProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<DashboardOverview />} />
            <Route path="anmeldung" element={<AnmeldungPage />} />
            <Route path="skatespots" element={<SkatespotsPage />} />
            <Route path="treffen" element={<TreffenPage />} />
            <Route path="admin" element={<AdminPage />} />
          </Route>
        </Routes>
      </ActionsProvider>
    </HashRouter>
  );
}
