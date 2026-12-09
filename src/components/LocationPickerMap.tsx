'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { NearbyPlace } from './PropertyMap';

interface LocationPickerMapProps {
  lat: number | null;
  lng: number | null;
  nearbyPlaces: NearbyPlace[];
  onLocationChange: (data: {
    lat: number;
    lng: number;
    nearbyPlaces: NearbyPlace[];
  }) => void;
}

function getDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export default function LocationPickerMap({
  lat,
  lng,
  nearbyPlaces,
  onLocationChange,
}: LocationPickerMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [detectingNearby, setDetectingNearby] = useState(false);

  const createGreenPinIcon = () =>
    L.divIcon({
      className: 'picker-green-pin',
      html: `
        <div style="
          width: 40px;
          height: 52px;
          display: flex;
          align-items: center;
          justify-content: center;
          filter: drop-shadow(0 5px 10px rgba(5, 150, 105, 0.4));
          cursor: grab;
        ">
          <svg width="40" height="52" viewBox="0 0 36 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M18 1C9.16344 1 2 8.16344 2 17C2 28.5 18 46.5 18 46.5C18 46.5 34 28.5 34 17C34 8.16344 26.8366 1 18 1Z"
              fill="#059669"
              stroke="#ffffff"
              stroke-width="2.5"
            />
            <circle cx="18" cy="17" r="6.5" fill="#ffffff" />
          </svg>
        </div>
      `,
      iconSize: [40, 52],
      iconAnchor: [20, 50],
    });

  // Fetch nearby facilities when user places or moves the pin
  const detectNearbyAndEmit = async (newLat: number, newLng: number) => {
    setDetectingNearby(true);
    // Immediately update coordinates first so UI is responsive
    onLocationChange({ lat: newLat, lng: newLng, nearbyPlaces: [] });

    const radius = 1500;
    const query = `
      [out:json][timeout:10];
      (
        nwr["railway"~"station|halt"](around:${radius},${newLat},${newLng});
        node["highway"="bus_stop"](around:${radius},${newLat},${newLng});
        nwr["amenity"="bus_station"](around:${radius},${newLat},${newLng});
        nwr["shop"="supermarket"](around:${radius},${newLat},${newLng});
        nwr["amenity"~"hospital|clinic|pharmacy"](around:${radius},${newLat},${newLng});
        nwr["amenity"~"school|university"](around:${radius},${newLat},${newLng});
      );
      out center 30;
    `;

    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: query,
      });
      const data = await res.json();
      const categorized: Record<string, NearbyPlace> = {};

      (data?.elements || []).forEach((el: any) => {
        const elLat = el.lat ?? el.center?.lat;
        const elLng = el.lon ?? el.center?.lon;
        if (typeof elLat !== 'number' || typeof elLng !== 'number') return;

        const tags = el.tags || {};
        let category: NearbyPlace['category'] | null = null;
        let icon = '📍';
        let defaultName = 'Nearby Place';

        if (tags.railway === 'station' || tags.railway === 'halt') {
          category = 'station';
          icon = '🚉';
          defaultName = 'Railway Station';
        } else if (tags.highway === 'bus_stop' || tags.amenity === 'bus_station') {
          category = 'bus';
          icon = '🚌';
          defaultName = 'Bus Stop';
        } else if (tags.shop === 'supermarket') {
          category = 'supermarket';
          icon = '🛒';
          defaultName = 'Supermarket';
        } else if (['hospital', 'clinic', 'pharmacy'].includes(tags.amenity)) {
          category = 'hospital';
          icon = '🏥';
          defaultName = tags.amenity === 'pharmacy' ? 'Pharmacy' : 'Hospital / Clinic';
        } else if (['school', 'university'].includes(tags.amenity)) {
          category = 'school';
          icon = '🏫';
          defaultName = tags.amenity === 'university' ? 'University' : 'School';
        }

        if (!category) return;

        const dist = getDistanceMeters(newLat, newLng, elLat, elLng);
        const placeName = tags['name:en'] || tags.name || defaultName;

        if (!categorized[category] || dist < categorized[category].distanceMeters) {
          categorized[category] = {
            id: `${category}-${el.id}`,
            name: placeName,
            category,
            label: defaultName,
            icon,
            lat: elLat,
            lng: elLng,
            distanceMeters: dist,
          };
        }
      });

      const order: NearbyPlace['category'][] = [
        'station',
        'bus',
        'supermarket',
        'hospital',
        'school',
      ];
      const detected = order
        .map((cat) => categorized[cat])
        .filter((item): item is NearbyPlace => Boolean(item));

      onLocationChange({ lat: newLat, lng: newLng, nearbyPlaces: detected });
    } catch {
      // Keep coordinates even if Overpass is temporarily unavailable
    } finally {
      setDetectingNearby(false);
    }
  };

  const placeOrMoveMarker = (newLat: number, newLng: number, shouldFetch = true) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!markerRef.current) {
      const marker = L.marker([newLat, newLng], {
        icon: createGreenPinIcon(),
        draggable: true,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        detectNearbyAndEmit(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng([newLat, newLng]);
    }

    if (shouldFetch) {
      detectNearbyAndEmit(Number(newLat.toFixed(6)), Number(newLng.toFixed(6)));
    }
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialCenter: [number, number] =
      typeof lat === 'number' && typeof lng === 'number' ? [lat, lng] : [7.2906, 80.6337];

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: typeof lat === 'number' ? 15 : 9,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      placeOrMoveMarker(e.latlng.lat, e.latlng.lng, true);
    });

    mapInstanceRef.current = map;

    if (typeof lat === 'number' && typeof lng === 'number') {
      placeOrMoveMarker(lat, lng, false);
    }

    const timer = setTimeout(() => map.invalidateSize(), 250);
    return () => {
      clearTimeout(timer);
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || !mapInstanceRef.current) return;

    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery + ', Sri Lanka'
        )}&limit=1`
      );
      const data = await res.json();
      if (data && data.length > 0) {
        const foundLat = parseFloat(data[0].lat);
        const foundLng = parseFloat(data[0].lon);
        mapInstanceRef.current.setView([foundLat, foundLng], 15);
        placeOrMoveMarker(foundLat, foundLng, true);
      } else {
        alert('එම ස්ථානය සොයාගත නොහැකි විය.');
      }
    } finally {
      setSearching(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation || !mapInstanceRef.current) {
      alert('ඔබගේ බ්‍රව්සරය GPS සඳහා සහාය නොදක්වයි.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const myLat = pos.coords.latitude;
        const myLng = pos.coords.longitude;
        mapInstanceRef.current?.setView([myLat, myLng], 16);
        placeOrMoveMarker(myLat, myLng, true);
      },
      () => alert('Location අවසරය (Permission) ලබා දෙන්න.')
    );
  };

  const removeNearbyPlace = (id: string) => {
    if (lat === null || lng === null) return;
    onLocationChange({
      lat,
      lng,
      nearbyPlaces: nearbyPlaces.filter((p) => p.id !== id),
    });
  };

  return (
    <div
      style={{
        border: '1px solid #cbd5e1',
        borderRadius: '14px',
        padding: '14px',
        background: '#f8fafc',
      }}
    >
      <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
        📍 දේපළ පිහිටි ස්ථානය සිතියමේ ලකුණු කරන්න (Pin Location)
      </div>
      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '10px' }}>
        සිතියම මත click කරන්න, නැතහොත් Green Pin එක ඇදගෙන (drag) නිවැරදි තැන තබන්න.
      </div>

      {/* Search & GPS Bar */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
        <div style={{ flex: 1, minWidth: '200px', display: 'flex', gap: '6px' }}>
          <input
            type="text"
            placeholder="නගරය හෝ පාර සොයන්න (උදා: Katugastota, Kandy)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearch(e);
              }
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: '13px',
            }}
          />
          <button
            type="button"
            onClick={handleSearch}
            disabled={searching}
            style={{
              background: '#0f172a',
              color: '#ffffff',
              border: 'none',
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '12.5px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {searching ? '...' : '🔍 Search'}
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          style={{
            background: '#ecfdf5',
            color: '#047857',
            border: '1px solid #a7f3d0',
            padding: '8px 12px',
            borderRadius: '8px',
            fontSize: '12.5px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          🎯 My Current Location
        </button>
      </div>

      {/* Interactive Map */}
      <div
        ref={mapContainerRef}
        style={{
          width: '100%',
          height: '320px',
          borderRadius: '12px',
          overflow: 'hidden',
          border: '1px solid #cbd5e1',
        }}
      />

      {/* Coordinates + Auto-detected Nearby Places Preview */}
      {lat !== null && lng !== null && (
        <div
          style={{
            marginTop: '12px',
            padding: '10px 12px',
            background: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
          }}
        >
          <div style={{ fontSize: '12px', color: '#059669', fontWeight: 700, marginBottom: '6px' }}>
            ✅ තෝරාගත් ස්ථානය: {lat.toFixed(5)}, {lng.toFixed(5)}
          </div>

          <div style={{ fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
            🧭 අවට ඇති වැදගත් පහසුකම් (Ad එක සමඟ Database එකට Save වේ):
          </div>

          {detectingNearby ? (
            <div style={{ fontSize: '12px', color: '#64748b' }}>
              ⏳ Station, Bus Stop, Supermarket ස්වයංක්‍රීයව හඳුනාගනිමින් පවතී...
            </div>
          ) : nearbyPlaces.length === 0 ? (
            <div style={{ fontSize: '12px', color: '#94a3b8' }}>
              1.5 km ඇතුළත ස්ථාන හමු නොවීය (Pin එක වෙනස් කර බලන්න).
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {nearbyPlaces.map((place) => (
                <span
                  key={place.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '999px',
                    padding: '4px 10px',
                    fontSize: '12px',
                    color: '#0f172a',
                  }}
                >
                  <span>{place.icon}</span>
                  <strong>{place.name}</strong>
                  <span style={{ color: '#059669', fontWeight: 700 }}>
                    ({formatDistance(place.distanceMeters)})
                  </span>
                  <button
                    type="button"
                    onClick={() => removeNearbyPlace(place.id)}
                    title="Remove this tag"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      fontWeight: 700,
                      padding: '0 2px',
                    }}
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}