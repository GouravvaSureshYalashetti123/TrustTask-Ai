import { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function TaskMap({
  tasks = [],
  selectedTaskId = null,
  onSelectTask,
  height = 520,
  pickerMode = false,
  pickedLocation = null,
  onPickLocation,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter = pickedLocation
      ? [pickedLocation.lat, pickedLocation.lng]
      : tasks[0]
      ? [tasks[0].lat, tasks[0].lng]
      : [37.7749, -122.4194];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode || !onPickLocation) return;

    function handleClick(e) {
      onPickLocation({
        lat: Math.round(e.latlng.lat * 10000) / 10000,
        lng: Math.round(e.latlng.lng * 10000) / 10000,
      });
    }

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickerMode, onPickLocation]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (pickerMode && pickedLocation) {
      const icon = L.divIcon({
        className: '',
        html: `<div class="price-marker-pin selected">📍 Task Pin</div>`,
      });
      L.marker([pickedLocation.lat, pickedLocation.lng], { icon }).addTo(group);
      map.panTo([pickedLocation.lat, pickedLocation.lng]);
      return;
    }

    const bounds = [];
    tasks.forEach((task) => {
      if (typeof task.lat !== 'number' || typeof task.lng !== 'number') return;
      const isSelected = task.id === selectedTaskId;
      const label = task.agreed_price
        ? `$${task.agreed_price}`
        : `$${task.budget_min}–$${task.budget_max}`;
      const icon = L.divIcon({
        className: '',
        html: `<div class="price-marker-pin ${isSelected ? 'selected' : ''}">${label}</div>`,
      });

      const marker = L.marker([task.lat, task.lng], { icon }).addTo(group);
      marker.bindTooltip(`${task.title} • ${task.location_name}`, {
        direction: 'top',
        offset: [0, -10],
      });
      marker.on('click', () => {
        onSelectTask?.(task.id);
      });
      bounds.push([task.lat, task.lng]);
    });

    if (selectedTaskId) {
      const target = tasks.find((t) => t.id === selectedTaskId);
      if (target) {
        map.panTo([target.lat, target.lng]);
      }
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }
  }, [tasks, selectedTaskId, pickerMode, pickedLocation, onSelectTask]);

  return (
    <div className="map-wrapper" style={{ height }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      <div
        style={{
          position: 'absolute',
          left: 12,
          bottom: 12,
          zIndex: 500,
          background: 'rgba(255,255,255,0.92)',
          padding: '6px 10px',
          borderRadius: 8,
          border: '1px solid #cbd5e1',
          fontSize: '0.76rem',
          fontWeight: 600,
          color: '#334155',
        }}
      >
        {pickerMode
          ? `Click map to move pin (${pickedLocation?.lat?.toFixed(4)}, ${pickedLocation?.lng?.toFixed(4)})`
          : `${tasks.length} local ${tasks.length === 1 ? 'task' : 'tasks'} mapped`}
      </div>
    </div>
  );
}
