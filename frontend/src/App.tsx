import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Nodes } from './pages/Nodes';
import { Cameras } from './pages/Cameras';
import { LiveView } from './pages/LiveView';
import { Alerts } from './pages/Alerts';
import { Settings } from './pages/Settings';
import { ThemeProvider } from './contexts/ThemeContext';
import { NotificationProvider } from './contexts/NotificationContext';

function App() {
  return (
    <ThemeProvider>
      <NotificationProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/nodes" element={<Nodes />} />
            <Route path="/cameras" element={<Cameras />} />
            <Route path="/live-view" element={<LiveView />} />
            <Route path="/alerts" element={<Alerts />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </Layout>
      </NotificationProvider>
    </ThemeProvider>
  );
}

export default App;
