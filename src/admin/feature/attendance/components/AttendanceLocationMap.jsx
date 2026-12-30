import { useEffect, useRef } from 'react';
import { env } from '@/config/env';

const initialCenter = { lat: 20.5937, lng: 78.9629 };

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
  return { lat, lng };
}

export function AttendanceLocationMap({ libraries, latitude, longitude, onSelect }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const markerListenerRef = useRef(null);
  const onSelectRef = useRef(onSelect);
  const coordinates = getCoordinates(latitude, longitude);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    if (!libraries || !containerRef.current) return undefined;

    const map = new libraries.maps.Map(containerRef.current, {
      center: initialCenter,
      zoom: 5,
      mapId: env.googleMapsMapId,
      streetViewControl: false,
      fullscreenControl: false,
    });
    const clickListener = map.addListener('click', (event) => {
      if (event.latLng) onSelectRef.current(event.latLng.lat(), event.latLng.lng());
    });
    mapRef.current = map;

    return () => {
      clickListener.remove();
      markerListenerRef.current?.();
      if (markerRef.current) markerRef.current.map = null;
      markerRef.current = null;
      markerListenerRef.current = null;
      mapRef.current = null;
    };
  }, [libraries]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !libraries) return;
    const position = getCoordinates(latitude, longitude);
    if (!position) {
      markerListenerRef.current?.();
      if (markerRef.current) markerRef.current.map = null;
      markerRef.current = null;
      markerListenerRef.current = null;
      return;
    }

    if (!markerRef.current) {
      const marker = new libraries.marker.AdvancedMarkerElement({
        map,
        position,
        gmpDraggable: true,
        title: 'Drag to adjust site location',
      });
      const handleDragEnd = () => {
        const selected = marker.position;
        if (!selected) return;
        const lat = typeof selected.lat === 'function' ? selected.lat() : selected.lat;
        const lng = typeof selected.lng === 'function' ? selected.lng() : selected.lng;
        onSelectRef.current(lat, lng);
      };
      marker.addEventListener('gmp-dragend', handleDragEnd);
      markerListenerRef.current = () => marker.removeEventListener('gmp-dragend', handleDragEnd);
      markerRef.current = marker;
    } else {
      markerRef.current.position = position;
    }
    map.panTo(position);
    if (map.getZoom() < 13) map.setZoom(13);
  }, [libraries, latitude, longitude]);

  return (
    <>
      <div
        ref={containerRef}
        className="attendance-site-map__canvas"
        role="application"
        aria-label="Interactive map. Click to set the site location."
      />
      {libraries ? (
        <div className="sr-only" role="status" aria-live="polite">
          {coordinates
            ? `Pin selected: ${coordinates.lat.toFixed(6)}, ${coordinates.lng.toFixed(6)}`
            : 'Click the map or use your location to set the site pin.'}
        </div>
      ) : null}
    </>
  );
}
