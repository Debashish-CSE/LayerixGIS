import { useRef, useState } from 'react';
import L from 'leaflet';
import { useStore } from '../store/useStore';
import { registry } from '../lib/registry';
import { parseLatLng } from '../lib/geo';
import Icon from './Icon';

export const APP_TITLE = import.meta.env.VITE_APP_TITLE || 'LayerixGIS';
export const APP_SUBTITLE = import.meta.env.VITE_APP_SUBTITLE || 'Faculty of Science Area · University of Chittagong';

let marker = null;
function dropMarker(lat, lng, label) {
  const map = registry.map;
  if (!map) return;
  if (marker) map.removeLayer(marker);
  marker = L.marker([lat, lng], { pmIgnore: true }).addTo(map);
  if (label) marker.bindPopup(label.replace(/[<>&]/g, ''));
  marker.openPopup();
  map.flyTo([lat, lng], Math.max(map.getZoom(), 16), { duration: 0.8 });
}

function GoToBox() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const abort = useRef(null);
  const toast = useStore((s) => s.toast);

  const submit = async (e) => {
    e.preventDefault();
    const text = q.trim();
    if (!text) return;
    const ll = parseLatLng(text);
    if (ll) {
      dropMarker(ll.lat, ll.lng, `${ll.lat}, ${ll.lng}`);
      setResults([]);
      return;
    }
    abort.current?.abort();
    abort.current = new AbortController();
    setBusy(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(text)}`, { signal: abort.current.signal, headers: { Accept: 'application/json' } });
      const data = await res.json();
      if (!data.length) toast('No places found', 'warning');
      setResults(data);
    } catch (err) {
      if (err.name !== 'AbortError') toast('Place search is unavailable right now', 'warning');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="goto" onSubmit={submit} role="search">
      <Icon name="search" size={15} />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a place or enter lat, lon…" aria-label="Search a place or coordinates" />
      {busy && <span className="spinner" />}
      {q && (
        <button type="button" className="icon-btn" onClick={() => { setQ(''); setResults([]); }} aria-label="Clear search">
          <Icon name="x" size={14} />
        </button>
      )}
      {results.length > 0 && (
        <ul className="goto-results">
          {results.map((r) => (
            <li key={r.place_id}>
              <button type="button" onClick={() => { dropMarker(Number(r.lat), Number(r.lon), r.display_name); setResults([]); }}>
                <Icon name="pin" size={13} /> {r.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

export default function Header() {
  const { user, panels, togglePanel, openModal, logout, apiStatus, theme, setTheme } = useStore();
  const layers = useStore((s) => s.layers);
  const features = layers.reduce((n, l) => n + l.features.length, 0);

  return (
    <header className="header">
      <button className="icon-btn only-narrow" onClick={() => togglePanel('left')} aria-label="Toggle layers panel"><Icon name="menu" size={20} /></button>
      <div className="brand">
        <img src="/favicon.svg" width="32" height="32" alt="" />
        <div>
          <h1>{APP_TITLE}</h1>
          <span className="sub">{APP_SUBTITLE}</span>
        </div>
      </div>
      <GoToBox />
      <div className="header-right">
        <div className="chips">
          <span className="chip"><b>Layers</b> {layers.length}</span>
          <span className="chip"><b>Features</b> {features.toLocaleString()}</span>
          <span className={`chip status ${apiStatus}`} title={apiStatus === 'online' ? 'Connected to the database' : 'Local mode - database not reachable'}>
            <Icon name={apiStatus === 'online' ? 'database' : 'cloudOff'} size={13} /> {apiStatus === 'online' ? 'Online' : apiStatus === 'offline' ? 'Local mode' : '…'}
          </span>
        </div>
        <button className={`btn ghost sm ${panels.table ? 'on' : ''}`} onClick={() => togglePanel('table')} title="Attribute table (T)">
          <Icon name="table" size={15} /> <span className="hide-narrow">Table</span>
        </button>
        <button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
          <Icon name={theme === 'light' ? 'moon' : 'sun'} size={16} />
        </button>
        {user ? (
          <button className="btn ghost sm" onClick={() => logout()} title={`Signed in as ${user.email} - click to sign out`}>
            <Icon name="user" size={15} /> <span className="hide-narrow">{user.name || user.email.split('@')[0]}</span> · Sign out
          </button>
        ) : (
          <button className="btn accent sm" onClick={() => openModal({ type: 'login' })} disabled={apiStatus === 'offline'} title={apiStatus === 'offline' ? 'Database not reachable' : 'Sign in to edit and save layers'}>
            <Icon name="user" size={15} /> Sign in
          </button>
        )}
        <button className="icon-btn only-narrow" onClick={() => togglePanel('right')} aria-label="Toggle details panel"><Icon name="panelRight" size={20} /></button>
      </div>
    </header>
  );
}
