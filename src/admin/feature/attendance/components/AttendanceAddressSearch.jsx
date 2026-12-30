import { useEffect, useRef, useState } from 'react';

export function AttendanceAddressSearch({ places, onSelect }) {
  const containerRef = useRef(null);
  const onSelectRef = useRef(onSelect);
  const [error, setError] = useState('');

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const container = containerRef.current;
    if (!places || !container) return undefined;

    let active = true;
    let selectionVersion = 0;
    const autocomplete = new places.PlaceAutocompleteElement();
    autocomplete.placeholder = 'Search a place, street or PIN code';
    autocomplete.description = 'Search for an address and select a suggestion.';
    autocomplete.setAttribute('aria-label', 'Search for an address');
    container.appendChild(autocomplete);

    const handleSelect = async (event) => {
      const version = ++selectionVersion;
      setError('');
      try {
        const place = event.placePrediction.toPlace();
        await place.fetchFields({ fields: ['formattedAddress', 'location'] });
        if (!active || version !== selectionVersion) return;
        if (!place.formattedAddress || !place.location) {
          setError('This result has no address or location. Select another result.');
          return;
        }
        onSelectRef.current(place.formattedAddress, place.location.lat(), place.location.lng());
      } catch {
        if (active && version === selectionVersion) {
          setError('Address details could not be loaded. Try again.');
        }
      }
    };
    const handleError = () => {
      selectionVersion += 1;
      setError('Address suggestions could not be loaded. Try again.');
    };
    autocomplete.addEventListener('gmp-select', handleSelect);
    autocomplete.addEventListener('gmp-error', handleError);

    return () => {
      active = false;
      autocomplete.removeEventListener('gmp-select', handleSelect);
      autocomplete.removeEventListener('gmp-error', handleError);
      autocomplete.remove();
    };
  }, [places]);

  return (
    <div className="field attendance-address-search">
      <div ref={containerRef} />
      {error ? (
        <span className="field__error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
