import { useStore, selectActiveLayer } from '../store/useStore';
import { getColorInfo, gradientCss } from '../lib/style';
import { layerBounds, formatDistance, formatArea } from '../lib/geo';
import { registry } from '../lib/registry';
import { exportGeoJSON, exportCSV, exportShapefile, exportPNG } from '../lib/exporters';
import Icon from './Icon';

function Legend({ layer }) {
  const updateStyle = useStore((s) => s.updateStyle);
  if (!layer) return <p className="hint">No layer selected.</p>;
  const info = getColorInfo(layer);
  if (info.type === 'solid') {
    return <div className="legend-solid"><span className="swatch sq" style={{ background: layer.style.fillColor, borderColor: layer.style.edgeColor }} /> {layer.name}<p className="hint">Choose a column under Style to classify features.</p></div>;
  }
  if (info.type === 'numeric') {
    const fmt = (v) => (Math.abs(v) >= 1000 ? v.toFixed(0) : String(Number(v.toFixed(3))));
    return (
      <div>
        <div className="legend-title">{layer.style.column}</div>
        <div className="colorbar" style={{ background: gradientCss(layer.style.colormap) }} />
        <div className="colorbar-labels"><span>{fmt(info.min)}</span><span>{fmt(info.max)}</span></div>
        <p className="hint">Grey = missing value</p>
      </div>
    );
  }
  const active = layer.style.categoryActive || {};
  const setAll = (v) => updateStyle(layer.id, { categoryActive: Object.fromEntries(info.catList.map((c) => [c, v])) });
  return (
    <div>
      <div className="legend-title">{layer.style.column}</div>
      <div className="cat-list">
        {info.catList.map((c) => (
          <button key={c} className={`cat-row ${active[c] === false ? 'off' : ''}`} onClick={() => updateStyle(layer.id, { categoryActive: { ...active, [c]: active[c] === false } })}>
            <span className="swatch" style={{ background: info.catColor[c] }} /><span className="cname" title={c}>{c}</span><span className="ccount">{info.bucketCounts[c] || 0}</span>
          </button>
        ))}
      </div>
      <p className="hint">Click a category to show/hide it. <button className="link" onClick={() => setAll(true)}>All</button> · <button className="link" onClick={() => setAll(false)}>None</button></p>
    </div>
  );
}

export default function RightPanel() {
  const layer = useStore(selectActiveLayer);
  const { user, apiStatus, measurements, removeMeasurement, clearMeasurements, units, setUnits, openModal, confirm, clearAll, toast, saveLayerToServer, basemap } = useStore();
  const open = useStore((s) => s.panels.right);
  const guard = (fn) => async () => {
    try { await fn(); } catch (e) { toast(e.message, 'error'); }
  };
  const need = !layer;
  const b = layer && layerBounds(layer);

  return (
    <aside className={`panel right ${open ? 'open' : ''}`} aria-label="Actions, legend and measurements">
      <section className="section"><div className="section-head static"><span>Export & actions</span></div>
        <div className="section-body">
          <div className="grid2">
            <button className="btn accent" disabled={need} onClick={() => registry.map && exportPNG(registry.map, layer?.name || 'map').catch((e) => toast(e.message, 'error'))}><Icon name="image" size={14} /> PNG</button>
            <button className="btn accent2" disabled={need} onClick={() => openModal({ type: 'pdf' })}><Icon name="file" size={14} /> PDF layout</button>
            <button className="btn teal" disabled={need} onClick={guard(() => exportGeoJSON(layer))}><Icon name="download" size={14} /> GeoJSON</button>
            <button className="btn teal" disabled={need} onClick={guard(() => exportCSV(layer))}><Icon name="download" size={14} /> CSV</button>
            <button className="btn teal span2" disabled={need} onClick={guard(() => exportShapefile(layer))}><Icon name="download" size={14} /> Shapefile (.zip)</button>
          </div>
          <div className="grid2">
            <button className="btn" disabled={need} onClick={() => layer && useStore.getState().zoomToLayer(layer.id)}><Icon name="target" size={14} /> Zoom to layer</button>
            <button className="btn green" disabled={need} onClick={() => openModal({ type: 'stats' })}><Icon name="chart" size={14} /> Statistics</button>
          </div>
          {layer?.local && user && apiStatus === 'online' && (
            <button className="btn block" onClick={guard(() => saveLayerToServer(layer.id))}><Icon name="save" size={14} /> Save layer to database</button>
          )}
          <button className="btn danger block" disabled={!useStore.getState().layers.length} onClick={() => confirm({ title: 'Remove all layers from view?', message: 'Layers saved in the database are not deleted — they reappear on reload.', confirmLabel: 'Remove all', danger: true, onConfirm: clearAll })}>
            <Icon name="x" size={14} /> Clear view
          </button>
        </div>
      </section>

      <section className="section"><div className="section-head static"><span>Legend</span></div><div className="section-body"><Legend layer={layer} /></div></section>

      <section className="section"><div className="section-head static"><span>Measurements</span>
        <div className="seg mini">{['metric', 'imperial'].map((u) => <button key={u} className={units === u ? 'active' : ''} onClick={() => setUnits(u)}>{u === 'metric' ? 'm / km' : 'ft / mi'}</button>)}</div>
      </div>
        <div className="section-body">
          {measurements.length === 0 ? <p className="hint">Use the ruler / area tools on the map toolbar. Results appear here.</p> : (
            <>
              <ul className="measure-list">
                {measurements.map((m, i) => (
                  <li key={m.id}>
                    <Icon name={m.mode === 'area' ? 'area' : 'ruler'} size={14} />
                    <span><b>{m.mode === 'area' ? formatArea(m.area, units) : formatDistance(m.length, units)}</b>
                      {m.mode === 'area' && <small> · perimeter {formatDistance(m.perimeter, units)}</small>}</span>
                    <button className="icon-btn" onClick={() => removeMeasurement(m.id)} aria-label={`Delete measurement ${i + 1}`}><Icon name="x" size={13} /></button>
                  </li>
                ))}
              </ul>
              <button className="btn ghost sm block" onClick={clearMeasurements}>Clear all measurements</button>
            </>
          )}
        </div>
      </section>

      <section className="section"><div className="section-head static"><span>Layer info</span></div>
        <div className="section-body">
          {!layer ? <p className="hint">No layer selected.</p> : (
            <dl className="info">
              <dt>Layer</dt><dd>{layer.name}</dd>
              <dt>Features</dt><dd>{layer.features.length.toLocaleString()}</dd>
              <dt>Geometry</dt><dd>{layer.geometryType}</dd>
              <dt>Storage</dt><dd>{layer.local ? 'This browser only' : 'Database'}</dd>
              <dt>CRS</dt><dd>WGS 84 (EPSG:4326)</dd>
              <dt>Columns</dt><dd>{layer.columns.length}</dd>
              {b && <><dt>Bounds</dt><dd className="mono">W {b[0][1].toFixed(5)} S {b[0][0].toFixed(5)}<br />E {b[1][1].toFixed(5)} N {b[1][0].toFixed(5)}</dd></>}
            </dl>
          )}
        </div>
      </section>
    </aside>
  );
}
