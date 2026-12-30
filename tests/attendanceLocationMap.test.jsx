import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AttendanceLocationMap } from '@/admin/feature/attendance/components/AttendanceLocationMap';

const leafletMocks = vi.hoisted(() => {
  const handlers = {};
  const markerHandlers = {};
  const map = {
    setView: vi.fn(function setView() {
      return this;
    }),
    on: vi.fn(function on(event, handler) {
      handlers[event] = handler;
      return this;
    }),
    getZoom: vi.fn(() => 5),
    removeLayer: vi.fn(),
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    remove: vi.fn(),
  };
  const tileLayer = {
    on: vi.fn(function on() {
      return this;
    }),
    addTo: vi.fn(function addTo() {
      return this;
    }),
  };
  const attribution = { addTo: vi.fn() };
  const marker = {
    position: null,
    on: vi.fn(function on(event, handler) {
      markerHandlers[event] = handler;
      return this;
    }),
    getLatLng: vi.fn(function getLatLng() {
      return { lat: this.position[0], lng: this.position[1] };
    }),
    setLatLng: vi.fn(function setLatLng(position) {
      this.position = position;
      return this;
    }),
    addTo: vi.fn(function addTo() {
      return this;
    }),
  };
  const icon = {};

  return {
    handlers,
    markerHandlers,
    map,
    tileLayer,
    attribution,
    marker,
    icon,
    markerOptions: null,
  };
});

vi.mock('leaflet', () => ({
  default: {
    map: vi.fn(() => leafletMocks.map),
    tileLayer: vi.fn(() => leafletMocks.tileLayer),
    control: { attribution: vi.fn(() => leafletMocks.attribution) },
    marker: vi.fn((position, options) => {
      leafletMocks.marker.position = position;
      leafletMocks.markerOptions = options;
      return leafletMocks.marker;
    }),
    divIcon: vi.fn(() => leafletMocks.icon),
  },
}));

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  leafletMocks.marker.position = null;
  leafletMocks.markerOptions = null;
  Object.keys(leafletMocks.handlers).forEach((event) => {
    delete leafletMocks.handlers[event];
  });
  Object.keys(leafletMocks.markerHandlers).forEach((event) => {
    delete leafletMocks.markerHandlers[event];
  });
});

describe('attendance location map', () => {
  it('passes a map click location to the site form', () => {
    const onSelect = vi.fn();
    render(<AttendanceLocationMap latitude="" longitude="" onSelect={onSelect} />);

    act(() => {
      leafletMocks.handlers.click({ latlng: { lat: 18.5, lng: 73.7 } });
    });

    expect(onSelect).toHaveBeenCalledWith(18.5, 73.7);
  });

  it('moves and drags the pin and provides working zoom controls', () => {
    const onSelect = vi.fn();
    const { rerender, unmount } = render(
      <AttendanceLocationMap latitude="" longitude="" onSelect={onSelect} />,
    );

    rerender(<AttendanceLocationMap latitude="18.5" longitude="73.7" onSelect={onSelect} />);

    expect(leafletMocks.marker.addTo).toHaveBeenCalledWith(leafletMocks.map);
    expect(leafletMocks.marker.on).toHaveBeenCalledWith('dragend', expect.any(Function));
    expect(leafletMocks.marker.position).toEqual([18.5, 73.7]);
    expect(leafletMocks.markerOptions).toMatchObject({
      draggable: true,
      title: 'Drag to adjust site location',
    });
    expect(leafletMocks.markerOptions.icon).toBe(leafletMocks.icon);
    expect(leafletMocks.map.setView).toHaveBeenLastCalledWith([18.5, 73.7], 13, {
      animate: false,
    });
    leafletMocks.marker.position = [18.6, 73.8];
    act(() => leafletMocks.markerHandlers.dragend());
    expect(onSelect).toHaveBeenCalledWith(18.6, 73.8);

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(leafletMocks.map.zoomIn).toHaveBeenCalledOnce();
    expect(leafletMocks.map.zoomOut).toHaveBeenCalledOnce();

    unmount();
    expect(leafletMocks.map.remove).toHaveBeenCalledOnce();
  });
});
