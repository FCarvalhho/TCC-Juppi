import { useEffect, useRef } from 'react';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export type MapChoice = { latitude: number; longitude: number; label: string };

export function AddressMap({ choices, selected, onChoose, disabled }: { choices: MapChoice[]; selected?: MapChoice; onChoose: (point: MapChoice) => void; disabled: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef<L.LayerGroup | null>(null);
  const chooseRef = useRef(onChoose);
  const disabledRef = useRef(disabled);
  useEffect(() => { chooseRef.current = onChoose; disabledRef.current = disabled; }, [onChoose, disabled]);

  useEffect(() => {
    if (!container.current) return;
    const instance = L.map(container.current, { scrollWheelZoom: false }).setView([-15.78, -47.93], 4);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' }).addTo(instance);
    const group = L.layerGroup().addTo(instance);
    map.current = instance;
    markers.current = group;
    instance.on('click', (event: L.LeafletMouseEvent) => {
      if (disabledRef.current) return;
      chooseRef.current({ latitude: event.latlng.lat, longitude: event.latlng.lng, label: 'Ponto escolhido no mapa' });
    });
    const timer = window.setTimeout(() => instance.invalidateSize(), 100);
    return () => { window.clearTimeout(timer); instance.remove(); map.current = null; markers.current = null; };
  }, []);

  useEffect(() => {
    const instance = map.current, group = markers.current;
    if (!instance || !group) return;
    group.clearLayers();
    const points = choices.filter(point => Number.isFinite(point.latitude) && Number.isFinite(point.longitude));
    points.forEach((point, index) => {
      const marker = L.circleMarker([point.latitude, point.longitude], { radius: 9, color: '#0343a4', fillColor: '#84d7f7', fillOpacity: .9 }).addTo(group);
      marker.bindTooltip(`${index + 1}. ${point.label}`);
      marker.on('click', event => { L.DomEvent.stopPropagation(event); if (!disabledRef.current) chooseRef.current(point); });
    });
    if (selected && Number.isFinite(selected.latitude) && Number.isFinite(selected.longitude)) {
      const marker = L.marker([selected.latitude, selected.longitude], { icon: L.divIcon({ className: 'address-drag-pin', html: '<span aria-hidden="true"></span>', iconSize: [30, 30], iconAnchor: [15, 15] }), draggable: !disabled }).addTo(group);
      marker.bindTooltip(selected.label);
      marker.on('dragend', () => { const location=marker.getLatLng(); chooseRef.current({latitude:location.lat,longitude:location.lng,label:'Ponto escolhido no mapa'}); });
      instance.setView([selected.latitude, selected.longitude], Math.max(instance.getZoom(), 16));
    } else if (points.length) {
      instance.fitBounds(L.latLngBounds(points.map(point => [point.latitude, point.longitude] as [number, number])), { padding: [30, 30], maxZoom: 16 });
    }
  }, [choices, selected, disabled]);

  return <div ref={container} className="address-map" role="application" aria-label="Mapa para escolher a localização da arena" />;
}
