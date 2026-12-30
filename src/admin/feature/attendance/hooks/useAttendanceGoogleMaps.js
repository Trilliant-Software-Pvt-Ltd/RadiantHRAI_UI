import { useEffect, useState } from 'react';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { env } from '@/config/env';

let librariesPromise;
let authenticationFailed = false;

function loadLibraries() {
  if (authenticationFailed) {
    return Promise.reject(new Error('Google Maps authorization failed.'));
  }
  if (!env.googleMapsApiKey) {
    return Promise.reject(new Error('Google Maps is not configured.'));
  }

  if (!librariesPromise) {
    setOptions({ key: env.googleMapsApiKey, v: 'weekly' });
    librariesPromise = Promise.all([
      importLibrary('maps'),
      importLibrary('marker'),
      importLibrary('places'),
    ]).then(([maps, marker, places]) => ({ maps, marker, places }));
  }
  return librariesPromise;
}

export function useAttendanceGoogleMaps() {
  const [libraries, setLibraries] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const previousAuthFailure = window.gm_authFailure;
    const handleAuthFailure = () => {
      authenticationFailed = true;
      if (active) {
        setLibraries(null);
        setError('Google Maps authorization failed. Check the API key and its restrictions.');
      }
      previousAuthFailure?.();
    };
    window.gm_authFailure = handleAuthFailure;

    loadLibraries().then(
      (loaded) => {
        if (active && !authenticationFailed) setLibraries(loaded);
      },
      () => {
        if (active) {
          if (authenticationFailed) {
            setError('Google Maps authorization failed. Check the API key and its restrictions.');
          } else if (!env.googleMapsApiKey) {
            setError('Google Maps is not configured. Set VITE_GOOGLE_MAPS_API_KEY and restart.');
          } else {
            setError('Google Maps could not load. Check its configuration and your connection.');
          }
        }
      },
    );

    return () => {
      active = false;
      if (window.gm_authFailure === handleAuthFailure) {
        window.gm_authFailure = previousAuthFailure;
      }
    };
  }, []);

  return { libraries, error };
}
