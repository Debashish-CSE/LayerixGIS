import { useRef, useState } from 'react';
import { useStore, selectActiveLayer, canEditLayer } from '../store/useStore';
import { CMAPS } from '../lib/colormaps';
import { gradientCss } from '../lib/style';
import { BASEMAPS } from '../lib/basemaps';
import Icon from './Icon';

function Section({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="section">
      <button className="section-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>{title}</span>
        <Icon name="chevron" size={14} className={open ? '' : 'rot'} />
      </button>
      {open && <div className="section-body">{children}</div>}
    </section>
  );
}

function Dropzone() {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const { importFiles, user, apiStatus, saveUploads, setSaveUploads, openModal } = useStore();
  const pick = (files) => files.length && importFiles(Array.from(files));
  return (
    <>
      <div
        className={`dropzone ${drag ? 'drag' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files); }}
      >
        <Icon name="upload" size={22} />
        <div className="t1">Click or drop files here</div>
        <div className="t2">Shapefile .zip (or loose .shp .dbf .prj)<br />GeoJSON · CSV · Excel (.xlsx)</div>
      </div>
      <input ref={inputRef} type="file" multiple hidden accept=".zip,.shp,.dbf,.shx,.prj,.cpg,.geojson,.json,.csv,.tsv,.xlsx" onChange={(e) => { pick(e.target.files); e.target.value = ''; }} />
      {apiStatus === 'online' && (user ? (
        <label className="check"><input type="checkbox" checked={saveUploads} onChange={(e) => setSaveUploads(e.target.checked)} /> Save uploads to the database</label>
      ) : (
        <p className="hint">Uploads stay in your browser. <button className="link" onClick={() => openModal({ type: 'login' })}>Sign in</button> to save them to the database.</p>
      ))}
    </>
  );
}

function LayerRow({ layer, active }) {
  const { setActive, toggleVisible, renameLayer, zoomToLayer, confirm, removeLayer, user } = useStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(layer.name);
  const commit = () => { setEditing(false); if (name.trim() && name !== layer.name) renameLayer(layer.id, name); else setName(layer.name); };
  const remove = () => {
    const permanent = !layer.local && user;
    confirm({
      title: permanent ? 'Delete layer permanently?' : 'Remove layer?',
      message: permanent ? `"${layer.name}" and all its features will be deleted from the database for everyone.` : `"${layer.name}" will be removed from your view.`,
      confirmLabel: permanent ? 'Delete' : 'Remove',
      danger: true,
      onConfirm: () => removeLayer(layer.id),
    });
  };
  return (
    <div className={`layer-item ${active ? 'active' : ''}`} onClick={() => setActive(layer.id)}>
      <button className="icon-btn" onClick={(e) => { e.stopPropagation(); toggleVisible(layer.id); }} aria-label={layer.visible ? 'Hide layer' : 'Show layer'}>
        <Icon name={layer.visible ? 'eye' : 'eyeOff'} size={15} />
      </button>
      {editing ? (
        <input className="rename" autoFocus value={name} onChange={(e) => setName(e.target.value)} onBlur={commit} onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { setName(layer.name); setEditing(false); } }} />
      ) : (
        <span className="lname" title={`${layer.name} — double-click to rename`} onDoubleClick={() => canEditLayer(layer, user) && setEditing(true)}>{layer.name}</span>
      )}
      {!layer.loaded ? <span className="spinner" /> : <span className="ltype" title={layer.local ? 'Only in this browser' : 'Stored in the database'}>{layer.geometryType === 'LineString' ? 'Line' : layer.geometryType}{layer.local ? '' : ' ·db'}</span>}
      <button className="icon-btn" onClick={(e) => { e.stopPropagation(); zoomToLayer(layer.id); }} aria-label="Zoom to layer"><Icon name="target" size={14} /></button>
      <button className="icon-btn danger" onClick={(e) => { e.stopPropagation(); remove(); }} aria-label="Remove layer"><Icon name="x" size={14} /></button>
    </div>
  );
}

function StylePanel() {
  const layer = useStore(selectActiveLayer);
  const updateStyle = useStore((s) => s.updateStyle);
  if (!layer) return <p className="hint">Select a layer to style it.</p>;
  const s = layer.style;
  const set = (patch) => updateStyle(layer.id, patch);
  const hasPoints = layer.geometryType === 'Point' || layer.geometryType === 'Mixed';
  return (
    <div className="form">
      <label className="field">Colour by column
        <select value={s.column} onChange={(e) => set({ column: e.target.value, categoryActive: {} })}>
          <option value="__solid__">— Solid colour —</option>
          {layer.columns.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
        </select>
      </label>
      <label className="field">Colormap
        <select value={s.colormap} onChange={(e) => set({ colormap: e.target.value })}>{Object.keys(CMAPS).map((n) => <option key={n}>{n}</option>)}</select>
        <span className="cmap-strip" style={{ background: gradientCss(s.colormap) }} />
      </label>
      <div className="row2">
        <label className="field">Fill<input type="color" value={s.fillColor} onChange={(e) => set({ fillColor: e.target.value })} /></label>
        <label className="field">Edge<input type="color" value={s.edgeColor} onChange={(e) => set({ edgeColor: e.target.value })} /></label>
      </div>
      <label className="field">Opacity <em>{s.opacity.toFixed(2)}</em>
        <input type="range" min="0.1" max="1" step="0.05" value={s.opacity} onChange={(e) => set({ opacity: Number(e.target.value) })} /></label>
      {hasPoints && <label className="field">Point size <em>{s.radius}px</em>
        <input type="range" min="2" max="20" step="1" value={s.radius} onChange={(e) => set({ radius: Number(e.target.value) })} /></label>}
      <label className="field">Line / edge width <em>{s.weight}px</em>
        <input type="range" min="0" max="8" step="0.5" value={s.weight} onChange={(e) => set({ weight: Number(e.target.value) })} /></label>
      {hasPoints && (
        <>
          <label className="field">Label field
            <select value={s.labelField || ''} onChange={(e) => set({ labelField: e.target.value || null })}>
              <option value="">— None —</option>
              {layer.columns.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </label>
          <label className="check"><input type="checkbox" checked={s.showLabels} onChange={(e) => set({ showLabels: e.target.checked })} /> Show point labels</label>
        </>
      )}
    </div>
  );
}

export default function LeftPanel() {
  const { layers, activeLayerId, search, setSearch, basemap, setBasemap } = useStore();
  const open = useStore((s) => s.panels.left);
  return (
    <aside className={`panel left ${open ? 'open' : ''}`} aria-label="Layers and style">
      <Section title="Load data"><Dropzone /></Section>
      <Section title={`Layers (${layers.length})`}>
        <div className="layer-list">
          {layers.length ? layers.map((l) => <LayerRow key={l.id} layer={l} active={l.id === activeLayerId} />) : <p className="hint">No layers loaded yet</p>}
        </div>
      </Section>
      <Section title="Search active layer">
        <div className="search-box">
          <Icon name="search" size={14} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="value, name, id…" aria-label="Search active layer" />
          {search && <button className="icon-btn" onClick={() => setSearch('')} aria-label="Clear"><Icon name="x" size={13} /></button>}
        </div>
      </Section>
      <Section title="Style"><StylePanel /></Section>
      <Section title="Basemap">
        <div className="seg grid">
          {Object.entries(BASEMAPS).map(([k, b]) => <button key={k} className={basemap === k ? 'active' : ''} onClick={() => setBasemap(k)}>{b.label}</button>)}
        </div>
      </Section>
    </aside>
  );
}
