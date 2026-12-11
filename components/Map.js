'use client';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { fmtTime } from '@/lib/format';

const COLORS = { working: '#0b6e4f', location_off: '#c62828', done: '#6b7785' };
const LABEL = { working: 'কাজে আছেন', location_off: 'লোকেশন বন্ধ', done: 'ছুটি হয়েছে' };

export default function Map({ workers, selectedId, trail, onSelect }) {
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const fitted = useRef(false);

  useEffect(() => {
    map.current = L.map(el.current).setView([23.8103, 90.4125], 11); // Dhaka default
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => { map.current.remove(); map.current = null; fitted.current = false; };
  }, []);

  useEffect(() => {
    if (!map.current) return;
    layer.current.clearLayers();
    const pts = [];
    workers.forEach((w) => {
      if (w.lat == null) return;
      const sel = w.user_id === selectedId;
      const m = L.circleMarker([w.lat, w.lng], {
        radius: sel ? 12 : 9, color: '#fff', weight: 2, fillColor: COLORS[w.state], fillOpacity: 1,
      }).addTo(layer.current);
      const div = document.createElement('div');
      div.innerHTML = `<b></b><br><span></span><br><small></small>`;
      div.querySelector('b').textContent = w.name;
      div.querySelector('span').textContent = LABEL[w.state];
      div.querySelector('small').textContent = `হাজিরা ${fmtTime(w.check_in_at)} · শেষ লোকেশন ${fmtTime(w.last_ok_at)}`;
      m.bindPopup(div);
      m.bindTooltip(w.name, { permanent: true, direction: 'top', offset: [0, -8] });
      m.on('click', () => onSelect?.(w.user_id));
      pts.push([w.lat, w.lng]);
    });
    if (trail?.length) {
      const line = trail.filter((p) => p.lat != null).map((p) => [p.lat, p.lng]);
      if (line.length) L.polyline(line, { color: '#1565c0', weight: 3, dashArray: '6 6' }).addTo(layer.current);
    }
    if (!fitted.current && pts.length) { map.current.fitBounds(pts, { padding: [40, 40], maxZoom: 16 }); fitted.current = true; }
  }, [workers, selectedId, trail, onSelect]);

  useEffect(() => {
    if (!map.current || !selectedId) return;
    const w = workers.find((x) => x.user_id === selectedId);
    if (w?.lat != null) map.current.flyTo([w.lat, w.lng], Math.max(map.current.getZoom(), 15));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return <div ref={el} className="mapbox" />;
}
