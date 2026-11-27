import { Navigate, Route, Routes } from 'react-router-dom';

import { AppShell } from '@x10/shared/runtime';

import { AboutPage } from './pages/AboutPage';
import { BarnPage } from './pages/BarnPage';
import { CalloutBoardPage } from './pages/CalloutBoardPage';
import { HomePage } from './pages/HomePage';
import { MutualAidPage } from './pages/MutualAidPage';
import { SpreaderChartPage } from './pages/SpreaderChartPage';
import { StormTablePage } from './pages/StormTablePage';

export function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <AppShell immersive>
            <HomePage />
          </AppShell>
        }
      />
      <Route path="/barn" element={<AppShell><BarnPage /></AppShell>} />
      <Route path="/storms" element={<AppShell><StormTablePage /></AppShell>} />
      <Route path="/spreader" element={<AppShell><SpreaderChartPage /></AppShell>} />
      <Route path="/callouts" element={<AppShell><CalloutBoardPage /></AppShell>} />
      <Route path="/mutual-aid" element={<AppShell><MutualAidPage /></AppShell>} />
      <Route path="/about" element={<AppShell><AboutPage /></AppShell>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
