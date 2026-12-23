import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { TemplatePage } from './pages/TemplatePage';
import { ProfilePage } from './pages/ProfilePage';
import { useHabitStore } from './store/useHabitStore';
import { applyTheme } from './utils/theme';

const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const DataPage = lazy(() =>
  import('./pages/DataPage').then((m) => ({ default: m.DataPage }))
);

function PageLoader() {
  return (
    <div className="py-12 flex items-center justify-center text-sm font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted">
      Memuat halaman...
    </div>
  );
}

export function App() {
  const init = useHabitStore((s) => s.init);
  const theme = useHabitStore((s) => s.theme);
  const unsavedCount = useHabitStore((s) => s.unsavedCount);

  useEffect(() => {
    void init();
  }, [init]);

  // Listen to OS color scheme changes when theme === 'system'
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (theme === 'system') applyTheme('system');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  // Exit guard: beforeunload when there are unsaved CSV changes
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (unsavedCount > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [unsavedCount]);

  return (
    <HashRouter>
      <Layout>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/template" element={<TemplatePage />} />
            <Route path="/riwayat" element={<HistoryPage />} />
            <Route path="/profil" element={<ProfilePage />} />
            <Route path="/data" element={<DataPage />} />
          </Routes>
        </Suspense>
      </Layout>
    </HashRouter>
  );
}

export default App;
