// Peta rute. Memakai Leaflet + OpenStreetMap; kalau Leaflet tidak ada, rute digambar polos.
import { TILE_URL, TILE_ATTRIBUTION } from './config.js';

function segments(points) {
  const out = [[]];
  for (const p of points) {
    if (p[3] && out.at(-1).length) out.push([]);
    out.at(-1).push([p[0], p[1]]);
  }
  return out;
}

export function createMap(el) {
  const L = window.L;
  if (!L) return plainMap(el);
  const map = L.map(el, { zoomControl: false });
  map.attributionControl.setPrefix(false);
  L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(map);
  map.setView([-2.5, 118], 4);
  const line = L.polyline([], { weight: 5, color: '#ee6c45' }).addTo(map);
  const dot = (color) => L.circleMarker([0, 0], { radius: 8, weight: 3, color: '#ffffff', fillColor: color, fillOpacity: 1 });
  const here = dot('#ee6c45');
  const first = dot('#1c1c1e');
  let centered = false;
  return {
    live(points, position) {
      line.setLatLngs(segments(points));
      if (!position) return;
      const at = [position.lat, position.lng];
      here.setLatLng(at).addTo(map);
      map.setView(at, centered ? map.getZoom() : 17, { animate: false });
      centered = true;
    },
    fit(points) {
      map.invalidateSize();
      if (!points.length) return;
      line.setLatLngs(segments(points));
      first.setLatLng([points[0][0], points[0][1]]).addTo(map);
      here.setLatLng([points.at(-1)[0], points.at(-1)[1]]).addTo(map);
      map.fitBounds(line.getBounds(), { padding: [24, 24], maxZoom: 17 });
    },
    resize: () => map.invalidateSize(),
    destroy: () => map.remove()
  };
}

function plainMap(el) {
  const draw = (points, position) => {
    const all = points.map((p) => [p[0], p[1]]);
    if (position) all.push([position.lat, position.lng]);
    if (!all.length) {
      el.innerHTML = '<div class="map-empty">Rute muncul begitu GPS bergerak</div>';
      return;
    }
    const k = Math.cos((all[0][0] * Math.PI) / 180);
    const xs = all.map((p) => p[1] * k);
    const ys = all.map((p) => -p[0]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const scale = Math.min(300 / Math.max(maxX - minX, 0.0015), 180 / Math.max(maxY - minY, 0.0009));
    const at = (lat, lng) => `${(170 + (lng * k - (minX + maxX) / 2) * scale).toFixed(1)},${(110 + (-lat - (minY + maxY) / 2) * scale).toFixed(1)}`;
    const lines = segments(points).map((s) => `<polyline points="${s.map((p) => at(p[0], p[1])).join(' ')}"/>`).join('');
    const end = all.at(-1);
    const [cx, cy] = at(end[0], end[1]).split(',');
    el.innerHTML = `<svg viewBox="0 0 340 220" role="img" aria-label="Rute lari"><g fill="none" stroke="#ee6c45" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${lines}</g><circle cx="${cx}" cy="${cy}" r="8" fill="#ee6c45" stroke="#fff" stroke-width="3"/></svg>`;
  };
  draw([]);
  return { live: draw, fit: (points) => draw(points), resize() {}, destroy: () => { el.innerHTML = ''; } };
}
