const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
const ESRI_ATTR = 'Tiles &copy; Esri';
const CARTO_ATTR = '&copy; OpenStreetMap contributors &copy; CARTO';

/**
 * Every basemap is a raster XYZ tile source that allows cross-origin image use, which is what makes
 * "Save as PNG" and the PDF layout work. `overlay` (optional) is a transparent layer drawn on top.
 * Add your own by appending an entry - no other code changes needed.
 */
export const BASEMAPS = {
  dark: { label: 'Dark', url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', options: { attribution: CARTO_ATTR, maxZoom: 20, subdomains: 'abcd' } },
  light: { label: 'Light', url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', options: { attribution: CARTO_ATTR, maxZoom: 20, subdomains: 'abcd' } },
  voyager: { label: 'Voyager', url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', options: { attribution: CARTO_ATTR, maxZoom: 20, subdomains: 'abcd' } },
  streets: { label: 'OSM Streets', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', options: { attribution: '&copy; OpenStreetMap contributors', maxZoom: 19 } },
  esriStreets: { label: 'Esri Streets', url: `${ESRI}/World_Street_Map/MapServer/tile/{z}/{y}/{x}`, options: { attribution: ESRI_ATTR, maxZoom: 19 } },
  sat: { label: 'Satellite', url: `${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`, options: { attribution: `${ESRI_ATTR} &mdash; Maxar, Earthstar Geographics`, maxZoom: 19 } },
  hybrid: {
    label: 'Hybrid',
    url: `${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`,
    options: { attribution: `${ESRI_ATTR} &mdash; Maxar, Earthstar Geographics`, maxZoom: 19 },
    overlay: { url: `${ESRI}/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`, options: { attribution: ESRI_ATTR, maxZoom: 19 } },
  },
  esriTopo: { label: 'Esri Topo', url: `${ESRI}/World_Topo_Map/MapServer/tile/{z}/{y}/{x}`, options: { attribution: ESRI_ATTR, maxZoom: 19 } },
  topo: { label: 'OpenTopoMap', url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', options: { attribution: 'Map data: &copy; OpenStreetMap contributors, SRTM | Style: &copy; OpenTopoMap (CC-BY-SA)', maxZoom: 17, subdomains: 'abc' } },
  gray: { label: 'Esri Gray', url: `${ESRI}/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`, options: { attribution: ESRI_ATTR, maxZoom: 16 } },
};
