import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import KurzregistrierungPage from '@/pages/KurzregistrierungPage';
import TeilnehmerregistrierungPage from '@/pages/TeilnehmerregistrierungPage';
import TeambildungPage from '@/pages/TeambildungPage';
import ProjektregistrierungPage from '@/pages/ProjektregistrierungPage';
import ProjektdefinitionPage from '@/pages/ProjektdefinitionPage';
import ProjektabgabePage from '@/pages/ProjektabgabePage';
import PitchPraesentationPage from '@/pages/PitchPraesentationPage';

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="kurzregistrierung" element={<KurzregistrierungPage />} />
          <Route path="teilnehmerregistrierung" element={<TeilnehmerregistrierungPage />} />
          <Route path="teambildung" element={<TeambildungPage />} />
          <Route path="projektregistrierung" element={<ProjektregistrierungPage />} />
          <Route path="projektdefinition" element={<ProjektdefinitionPage />} />
          <Route path="projektabgabe" element={<ProjektabgabePage />} />
          <Route path="pitch-praesentation" element={<PitchPraesentationPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}