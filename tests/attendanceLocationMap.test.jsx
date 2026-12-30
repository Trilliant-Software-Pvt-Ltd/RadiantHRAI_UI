import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AttendanceLocationMap } from '@/admin/feature/attendance/components/AttendanceLocationMap';
import { AttendanceAddSite } from '@/admin/feature/attendance/components/AttendanceAddSite';

const mocks = vi.hoisted(() => {
  const mapHandlers = {};
  const markerHandlers = {};
  const map = {
    addListener: vi.fn((name, handler) => {
      mapHandlers[name] = handler;
      return { remove: vi.fn() };
    }),
    panTo: vi.fn(),
    getZoom: vi.fn(() => 5),
    setZoom: vi.fn(),
  };
  const marker = {
    position: null,
    addEventListener: vi.fn((name, handler) => {
      markerHandlers[name] = handler;
    }),
    removeEventListener: vi.fn(),
  };
  const libraries = {
    maps: {
      Map: vi.fn(function Map() {
        return map;
      }),
    },
    marker: {
      AdvancedMarkerElement: vi.fn(function AdvancedMarkerElement(options) {
        marker.position = options.position;
        marker.map = options.map;
        return marker;
      }),
    },
    places: {
      PlaceAutocompleteElement: vi.fn(function PlaceAutocompleteElement() {
        return document.createElement('gmp-place-autocomplete');
      }),
    },
  };
  return { mapHandlers, markerHandlers, map, marker, libraries };
});

vi.mock('@/admin/feature/attendance/hooks/useAttendanceGoogleMaps', () => ({
  useAttendanceGoogleMaps: () => ({ libraries: mocks.libraries, error: '' }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('attendance location map', () => {
  it('updates coordinates from map clicks and dragged pins', () => {
    const onSelect = vi.fn();
    const { rerender, unmount } = render(
      <AttendanceLocationMap
        libraries={mocks.libraries}
        latitude=""
        longitude=""
        onSelect={onSelect}
      />,
    );

    expect(screen.getByRole('status')).toHaveClass('sr-only');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Click the map or use your location to set the site pin.',
    );

    act(() => {
      mocks.mapHandlers.click({ latLng: { lat: () => 18.5, lng: () => 73.7 } });
    });
    expect(onSelect).toHaveBeenCalledWith(18.5, 73.7);

    rerender(
      <AttendanceLocationMap
        libraries={mocks.libraries}
        latitude="18.5"
        longitude="73.7"
        onSelect={onSelect}
      />,
    );
    expect(mocks.libraries.marker.AdvancedMarkerElement).toHaveBeenCalledWith(
      expect.objectContaining({ gmpDraggable: true, position: { lat: 18.5, lng: 73.7 } }),
    );
    expect(mocks.map.panTo).toHaveBeenCalledWith({ lat: 18.5, lng: 73.7 });
    expect(screen.getByRole('status')).toHaveTextContent('Pin selected: 18.500000, 73.700000');

    mocks.marker.position = { lat: 18.6, lng: 73.8 };
    act(() => mocks.markerHandlers['gmp-dragend']());
    expect(onSelect).toHaveBeenCalledWith(18.6, 73.8);
    unmount();
    expect(mocks.marker.removeEventListener).toHaveBeenCalledWith(
      'gmp-dragend',
      expect.any(Function),
    );
  });

  it('fills the address and coordinates after a Google search selection', async () => {
    const organization = { name: 'Example', entities: [] };
    render(
      <AttendanceAddSite
        organizations={[organization]}
        selectedOrganization={organization}
        selectedEntity={null}
        onCancel={vi.fn()}
        onPreviewSubmit={vi.fn()}
      />,
    );

    const widget = screen.getByLabelText('Search for an address');
    expect(widget.closest('header')).toContainElement(
      screen.getByRole('heading', { name: 'Location on map' }),
    );
    expect(screen.queryByText('Search address')).not.toBeInTheDocument();
    expect(screen.queryByText('No pin yet')).not.toBeInTheDocument();
    const fetchFields = vi.fn().mockResolvedValue();
    const event = new Event('gmp-select');
    event.placePrediction = {
      toPlace: () => ({
        fetchFields,
        formattedAddress: 'Example street, Pune',
        location: { lat: () => 18.5, lng: () => 73.7 },
      }),
    };
    await act(async () => widget.dispatchEvent(event));

    expect(fetchFields).toHaveBeenCalledWith({ fields: ['formattedAddress', 'location'] });
    expect(screen.getByRole('searchbox', { name: /Find address/ })).toHaveValue(
      'Example street, Pune',
    );
    expect(screen.getByRole('textbox', { name: /Latitude/ })).toHaveValue('18.500000');
    expect(screen.getByRole('textbox', { name: /Longitude/ })).toHaveValue('73.700000');
    expect(screen.queryByText('Pin selected', { exact: true })).not.toBeInTheDocument();
    await waitFor(() => expect(mocks.map.panTo).toHaveBeenCalledWith({ lat: 18.5, lng: 73.7 }));
  });

  it('reports a failed Google address lookup without changing the address', async () => {
    const organization = { name: 'Example', entities: [] };
    render(
      <AttendanceAddSite
        organizations={[organization]}
        selectedOrganization={organization}
        selectedEntity={null}
        onCancel={vi.fn()}
        onPreviewSubmit={vi.fn()}
      />,
    );
    const event = new Event('gmp-select');
    event.placePrediction = {
      toPlace: () => ({ fetchFields: vi.fn().mockRejectedValue(new Error('unavailable')) }),
    };
    await act(async () => screen.getByLabelText('Search for an address').dispatchEvent(event));

    expect(screen.getByRole('alert')).toHaveTextContent('Address details could not be loaded');
    expect(screen.getByRole('searchbox', { name: /Find address/ })).toHaveValue('');
  });
});
