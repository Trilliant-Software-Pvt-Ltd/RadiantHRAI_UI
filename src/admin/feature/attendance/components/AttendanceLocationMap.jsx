import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const initialCenter = [20.5937, 78.9629];
const tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const tileAttribution =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const locationIcon = L.divIcon({
  className: 'attendance-site-map__marker',
  html: '<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 29S3 20.2 3 12a9 9 0 1 1 18 0c0 8.2-9 17-9 17Z" fill="#2563eb" stroke="#fff" stroke-width="2.5"/><circle cx="12" cy="12" r="3.5" fill="#fff"/></svg>',
  iconSize: [36, 45],
  iconAnchor: [18, 44],
});

function getCoordinates(latitude, longitude) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (
    !latitude?.trim() ||
    !longitude?.trim() ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }
  return [lat, lng];
}

export function AttendanceLocationMap({ latitude, longitude, onSelect }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onSelectRef = useRef(onSelect);
  const [tileError, setTileError] = useState(false);
  const coordinates = getCoordinates(latitude, longitude);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const map = L.map(container, { zoomControl: false, attributionControl: false }).setView(
      initialCenter,
      5,
    );
    const tiles = L.tileLayer(tileUrl, { attribution: tileAttribution, maxZoom: 19 });
    tiles.on('tileerror', () => setTileError(true));
    tiles.addTo(map);
    L.control.attribution({ prefix: false, position: 'bottomleft' }).addTo(map);
    map.on('click', (event) => {
      onSelectRef.current(event.latlng.lat, event.latlng.lng);
    });
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const selectedCoordinates = getCoordinates(latitude, longitude);
    if (!selectedCoordinates) {
      if (markerRef.current) {
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      return;
    }

    let shouldCenterMap = !markerRef.current;
    if (markerRef.current) {
      const currentPosition = markerRef.current.getLatLng();
      shouldCenterMap =
        Math.abs(currentPosition.lat - selectedCoordinates[0]) > 0.00001 ||
        Math.abs(currentPosition.lng - selectedCoordinates[1]) > 0.00001;
      markerRef.current.setLatLng(selectedCoordinates);
    } else {
      const marker = L.marker(selectedCoordinates, {
        alt: 'Selected site location',
        draggable: true,
        icon: locationIcon,
        title: 'Drag to adjust site location',
      });
      marker.on('dragend', () => {
        const position = marker.getLatLng();
        onSelectRef.current(position.lat, position.lng);
      });
      markerRef.current = marker.addTo(map);
    }
    if (shouldCenterMap) {
      map.setView(selectedCoordinates, Math.max(map.getZoom(), 13), { animate: false });
    }
  }, [latitude, longitude]);

  return (
    <>
      <div
        ref={containerRef}
        className="attendance-site-map__canvas"
        role="application"
        aria-label="Interactive map. Click to set the site location."
      />
      <div className="attendance-site-map__message" role="status" aria-live="polite">
        <span>
          {tileError
            ? 'Map tiles could not be loaded. Check your connection.'
            : coordinates
              ? `Pin selected: ${coordinates[0].toFixed(6)}, ${coordinates[1].toFixed(6)}`
              : 'Click the map or use your location to set the site pin.'}
        </span>
      </div>
      <div className="attendance-site-map__zoom" aria-label="Map zoom controls">
        <button type="button" aria-label="Zoom in" onClick={() => mapRef.current?.zoomIn()}>
          +
        </button>
        <button type="button" aria-label="Zoom out" onClick={() => mapRef.current?.zoomOut()}>
          −
        </button>
      </div>
    </>
  );
}
