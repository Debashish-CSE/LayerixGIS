import { useEffect } from 'react';
import { useStore, applyTheme } from './store/useStore';
import { registry } from './lib/registry';
import Header, { APP_TITLE, APP_SUBTITLE } from './components/Header';
import LeftPanel from './components/LeftPanel';
import RightPanel from './components/RightPanel';
import MapView from './components/MapView';
import AttributeTable from './components/AttributeTable';
import Modals from './components/Modals';
import { Toasts, Busy } from './components/Overlays';

export default function App() {
  const tablePanel = useStore((s) => s.panels.table);

  useEffect(() => {
    document.title = `${APP_TITLE} · ${APP_SUBTITLE}`;
    applyTheme(useStore.getState().theme);
    useStore.getState().init();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (/input|textarea|select/i.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      const s = useStore.getState();
      if (e.key === 'Escape') {
        if (registry.measuring) registry.cancelMeasure?.();
        else if (s.modal) s.closeModal();
        else s.clearTool();
      } else if (e.key === 'm' || e.key === 'M') s.setTool('measure-distance');
      else if (e.key === 'a' || e.key === 'A') s.setTool('measure-area');
      else if (e.key === 'e' || e.key === 'E') s.setTool('edit');
      else if (e.key === 't' || e.key === 'T') s.togglePanel('table');
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="app">
      <Header />
      <div className="layout">
        <LeftPanel />
        <main className="center">
          <MapView />
          {tablePanel && <AttributeTable />}
        </main>
        <RightPanel />
      </div>
      <Modals />
      <Busy />
      <Toasts />
    </div>
  );
}
