'use client';

export type LocationLevel =
  | 'country'
  | 'state'
  | 'district'
  | 'taluk'
  | 'city'
  | 'pincode';

export interface PlaceSuggestion {
  placeId: string;
  primaryText: string;
  secondaryText: string;
  description: string;
  source: 'google' | 'master';
  masterId?: string;
}

interface GoogleAutocompletePrediction {
  place_id: string;
  description: string;
  structured_formatting?: {
    main_text?: string;
    secondary_text?: string;
  };
}

interface GoogleAutocompleteService {
  getPlacePredictions: (
    request: {
      input: string;
      types?: string[];
      componentRestrictions?: { country: string };
      sessionToken?: unknown;
    },
    callback: (
      predictions: GoogleAutocompletePrediction[] | null,
      status: string,
    ) => void,
  ) => void;
}

interface GoogleMapsPlacesNamespace {
  AutocompleteService: new () => GoogleAutocompleteService;
  AutocompleteSessionToken: new () => unknown;
}

declare global {
  interface Window {
    google?: {
      maps?: {
        places?: GoogleMapsPlacesNamespace;
      };
    };
  }
}

let loadPromise: Promise<GoogleMapsPlacesNamespace | null> | null = null;

export function getGoogleMapsApiKey(): string {
  return (process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '').trim();
}

export function loadGooglePlaces(): Promise<GoogleMapsPlacesNamespace | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.google?.maps?.places) {
    return Promise.resolve(window.google.maps.places);
  }

  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) {
    return Promise.resolve(null);
  }

  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-google-places-loader="true"]',
    );
    if (existing) {
      existing.addEventListener('load', () => {
        resolve(window.google?.maps?.places ?? null);
      });
      existing.addEventListener('error', () => resolve(null));
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey,
    )}&libraries=places&loading=async`;
    script.async = true;
    script.defer = true;
    script.dataset.googlePlacesLoader = 'true';

    script.onload = () => {
      resolve(window.google?.maps?.places ?? null);
    };
    script.onerror = () => {
      loadPromise = null;
      resolve(null);
    };

    document.head.appendChild(script);
  });

  return loadPromise;
}

const CITY_ALIASES: Record<string, string> = {
  mysore: 'mysuru',
  bangalore: 'bengaluru',
  bombay: 'mumbai',
  calcutta: 'kolkata',
  madras: 'chennai',
  poona: 'pune',
  baroda: 'vadodara',
  trivandrum: 'thiruvananthapuram',
  cochin: 'kochi',
  benares: 'varanasi',
  cawnpore: 'kanpur',
  gauhati: 'guwahati',
  orissa: 'odisha',
  pondicherry: 'puducherry',
  uttaranchal: 'uttarakhand',
};

export function normalizeLocationName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/\b(district|state|union territory|city|town)\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return CITY_ALIASES[cleaned] ?? cleaned;
}

export async function fetchGooglePlaceSuggestions(params: {
  input: string;
  level: LocationLevel;
  countryCode?: string;
  parentContext?: string;
  sessionToken?: unknown;
}): Promise<{
  suggestions: PlaceSuggestion[];
  status: 'OK' | 'ZERO_RESULTS' | 'UNAVAILABLE' | 'ERROR';
}> {
  const places = await loadGooglePlaces();
  if (!places) {
    return { suggestions: [], status: 'UNAVAILABLE' };
  }

  const service = new places.AutocompleteService();
  const typesMap: Record<LocationLevel, string[]> = {
    country: ['country'],
    state: ['administrative_area_level_1'],
    district: ['(regions)'],
    taluk: ['(regions)'],
    city: ['(cities)'],
    pincode: ['postal_code'],
  };

  const queryInput =
    params.parentContext && params.level !== 'country'
      ? `${params.input}, ${params.parentContext}`
      : params.input;

  return new Promise((resolve) => {
    service.getPlacePredictions(
      {
        input: queryInput,
        types: typesMap[params.level],
        componentRestrictions:
          params.level !== 'country' && params.countryCode
            ? { country: params.countryCode.toLowerCase() }
            : undefined,
        sessionToken: params.sessionToken,
      },
      (predictions, status) => {
        if (status === 'OK' && predictions) {
          resolve({
            status: 'OK',
            suggestions: predictions.map((p) => ({
              placeId: p.place_id,
              primaryText:
                p.structured_formatting?.main_text ?? p.description.split(',')[0],
              secondaryText: p.structured_formatting?.secondary_text ?? '',
              description: p.description,
              source: 'google',
            })),
          });
        } else if (status === 'ZERO_RESULTS') {
          resolve({ suggestions: [], status: 'ZERO_RESULTS' });
        } else {
          resolve({ suggestions: [], status: 'ERROR' });
        }
      },
    );
  });
}
