'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { supabase } from '@/lib/supabase';

export interface NearbyPlace {
  id: string;
  name: string;
  category: 'station' | 'bus' | 'supermarket' | 'hospital' | 'school';
  label: string;
  icon: string;
  lat: number;
  lng: number;
  distanceMeters: number;
}

export interface MapProperty {
  id: string;
  title: string;
  price: number;
  district: string;
  city?: string;
  lat: number;
  lng: number;
  image_url?: string;
  whatsapp?: string;
  prop_type?: string;
  nearby_places?: NearbyPlace[];
}

interface PropertyMapProps {
  properties: MapProperty[];
  onSelectProperty?: (property: MapProperty) => void;
}

type MapLayerMode = 'street' | 'satellite';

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

export default function PropertyMap({ properties, onSelectProperty }: PropertyMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const labelLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const nearbyLayerRef = useRef<L.LayerGroup | null>(null);

  // Instant in-memory cache so re-clicking any pin is 0ms
  const nearbyCacheRef = useRef<Record<string, NearbyPlace[]>>({});

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [layerMode, setLayerMode] = useState<MapLayerMode>('street');
  const [activeProperty, setActiveProperty] = useState<MapProperty | null>(null);

  const [nearbyPlaces, setNearbyPlaces] = useState<NearbyPlace[]>([]);
  const [loadingNearby, setLoadingNearby] = useState(false);

  // Helper to render nearby facility badges on the map
  const plotNearbyPinsOnMap = (places: NearbyPlace[]) => {
    const nearbyLayer = nearbyLayerRef.current;
    if (!nearbyLayer) return;
    nearbyLayer.clearLayers();

    places.forEach((place) => {
      const facilityIcon = L.divIcon({
        className: 'nearby-facility-pin',
        html: `
          <div style="
            background: #ffffff;
            border: 2px solid #2563eb;
            border-radius: 999px;
            padding: 3px 7px;
            font-size: 11px;
            font-weight: 700;
            color: #1e293b;
            box-shadow: 0 2px 6px rgba(0,0,0,0.2);
            white-space: nowrap;
            display: inline-flex;
            align-items: center;
            gap: 3px;
          ">
            <span>${place.icon}</span>
            <span>${formatDistance(place.distanceMeters)}</span>
          </div>
        `,
        iconSize: [74, 26],
        iconAnchor: [37, 13],
      });

      L.marker([place.lat, place.lng], { icon: facilityIcon })
        .bindTooltip(
          `<div style="font-family: system-ui, sans-serif; font-size: 12px;">
            <strong>${place.icon} ${place.name}</strong><br/>
            <span style="color:#64748b;">දුර: ${formatDistance(place.distanceMeters)}</span>
          </div>`,
          { direction: 'top' }
        )
        .addTo(nearbyLayer);
    });
  };

  // 1. Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [7.8731, 80.7718],
      zoom: 8,
      zoomControl: false,
    });

    const streetLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    const nearbyLayer = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    baseLayerRef.current = streetLayer;
    markersLayerRef.current = markersLayer;
    nearbyLayerRef.current = nearbyLayer;

    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 250);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapInstanceRef.current = null;
      baseLayerRef.current = null;
      labelLayerRef.current = null;
      markersLayerRef.current = null;
      nearbyLayerRef.current = null;
    };
  }, []);

  // 2. Switch between Street Map & Satellite View
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
      baseLayerRef.current = null;
    }
    if (labelLayerRef.current) {
      map.removeLayer(labelLayerRef.current);
      labelLayerRef.current = null;
    }

    if (layerMode === 'satellite') {
      const satLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri & OpenStreetMap',
          maxZoom: 19,
        }
      ).addTo(map);

      const labels = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 19,
        }
      ).addTo(map);

      baseLayerRef.current = satLayer;
      labelLayerRef.current = labels;
    } else {
      const streetLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);
      baseLayerRef.current = streetLayer;
    }
  }, [layerMode]);

  // 3. Instant DB/Cache Lookup First -> Overpass Fallback + Auto-Save to Supabase
  useEffect(() => {
    if (nearbyLayerRef.current) {
      nearbyLayerRef.current.clearLayers();
    }

    if (!activeProperty) {
      setNearbyPlaces([]);
      return;
    }

    // Step A: Check if already saved in Supabase DB row (0ms instant!)
    if (Array.isArray(activeProperty.nearby_places) && activeProperty.nearby_places.length > 0) {
      setNearbyPlaces(activeProperty.nearby_places);
      plotNearbyPinsOnMap(activeProperty.nearby_places);
      return;
    }

    // Step B: Check in-memory session cache (0ms instant!)
    if (nearbyCacheRef.current[activeProperty.id]) {
      const cached = nearbyCacheRef.current[activeProperty.id];
      setNearbyPlaces(cached);
      plotNearbyPinsOnMap(cached);
      return;
    }

    let cancelled = false;

    const fetchAndCacheNearbyFacilities = async () => {
      setLoadingNearby(true);
      setNearbyPlaces([]);

      const { lat, lng, id } = activeProperty;
      const radius = 1500;

      const query = `
        [out:json][timeout:10];
        (
          nwr["railway"~"station|halt"](around:${radius},${lat},${lng});
          node["highway"="bus_stop"](around:${radius},${lat},${lng});
          nwr["amenity"="bus_station"](around:${radius},${lat},${lng});
          nwr["shop"="supermarket"](around:${radius},${lat},${lng});
          nwr["amenity"~"hospital|clinic|pharmacy"](around:${radius},${lat},${lng});
          nwr["amenity"~"school|university"](around:${radius},${lat},${lng});
        );
        out center 30;
      `;

      try {
        const res = await fetch('https://overpass-api.de/api/interpreter', {
          method: 'POST',
          body: query,
        });
        const data = await res.json();
        if (cancelled || !data?.elements) return;

        const categorized: Record<string, NearbyPlace> = {};

        data.elements.forEach((el: any) => {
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

          const dist = getDistanceMeters(lat, lng, elLat, elLng);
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

        const orderedCategories: NearbyPlace['category'][] = [
          'station',
          'bus',
          'supermarket',
          'hospital',
          'school',
        ];

        const results = orderedCategories
          .map((cat) => categorized[cat])
          .filter((item): item is NearbyPlace => Boolean(item));

        nearbyCacheRef.current[id] = results;
        setNearbyPlaces(results);
        plotNearbyPinsOnMap(results);

        // Save to Supabase DB in background so future clicks are instant for all users
        if (results.length > 0) {
          supabase
            .from('properties')
            .update({ nearby_places: results })
            .eq('id', id)
            .then(() => {});
        }
      } catch {
        // Silent fallback
      } finally {
        if (!cancelled) setLoadingNearby(false);
      }
    };

    fetchAndCacheNearbyFacilities();

    return () => {
      cancelled = true;
    };
  }, [activeProperty]);

  // 4. Render Green Google-style Teardrop Pins
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();
    const bounds: L.LatLngExpression[] = [];

    properties.forEach((prop) => {
      if (typeof prop.lat !== 'number' || typeof prop.lng !== 'number') return;

      const isSelected = activeProperty?.id === prop.id;

      const greenPinIcon = L.divIcon({
        className: 'custom-green-google-pin',
        html: `
          <div style="
            position: relative;
            width: 38px;
            height: 50px;
            display: flex;
            align-items: center;
            justify-content: center;
            filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.32));
            cursor: pointer;
            transform: ${isSelected ? 'translateY(-5px) scale(1.15)' : 'translateY(0) scale(1)'};
            transition: transform 0.18s ease;
          ">
            <svg width="38" height="50" viewBox="0 0 36 48" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M18 1C9.16344 1 2 8.16344 2 17C2 28.5 18 46.5 18 46.5C18 46.5 34 28.5 34 17C34 8.16344 26.8366 1 18 1Z"
                fill="${isSelected ? '#047857' : '#059669'}"
                stroke="#ffffff"
                stroke-width="2.4"
              />
              <circle cx="18" cy="17" r="6.5" fill="#ffffff" />
            </svg>
          </div>
        `,
        iconSize: [38, 50],
        iconAnchor: [19, 48],
        popupAnchor: [0, -46],
      });

      const marker = L.marker([prop.lat, prop.lng], { icon: greenPinIcon });

      marker.bindTooltip(
        `<div style="font-family: system-ui, sans-serif; font-weight: 700; color: #0f172a; padding: 2px 4px;">
          Rs. ${Number(prop.price).toLocaleString()} / mo
          <div style="font-weight: 500; font-size: 11px; color: #64748b;">${prop.title}</div>
        </div>`,
        { direction: 'top', offset: [0, -44] }
      );

      marker.on('click', () => {
        setActiveProperty(prop);
        map.setView([prop.lat, prop.lng], Math.max(map.getZoom(), 14), { animate: true });
        if (onSelectProperty) {
          onSelectProperty(prop);
        }
      });

      marker.addTo(markersLayer);
      bounds.push([prop.lat, prop.lng]);
    });

    if (bounds.length > 0 && !activeProperty) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [55, 55], maxZoom: 13 });
    }
  }, [properties, activeProperty, onSelectProperty]);

  // 5. Free Nominatim Location Search
  const handleLocationSearch = async (e: React.FormEvent) => {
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
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        mapInstanceRef.current.setView([lat, lon], 15);
      } else {
        alert('එම ස්ථානය සොයාගත නොහැකි විය. වෙනත් නගරයක් උත්සාහ කරන්න.');
      }
    } catch {
      alert('සිතියම සෙවීමේදී දෝෂයක් ඇති විය.');
    } finally {
      setSearching(false);
    }
  };

  // 6. Near Me (GPS)
  const handleNearMe = () => {
    if (!navigator.geolocation || !mapInstanceRef.current) {
      alert('ඔබගේ බ්‍රව්සරය GPS සඳහා සහාය නොදක්වයි.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mapInstanceRef.current?.setView([pos.coords.latitude, pos.coords.longitude], 15);
      },
      () => {
        alert('ඔබගේ ස්ථානය (Location) ලබාගැනීමට අවසර දෙන්න.');
      }
    );
  };

  const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut();

  const focusNearbyPlace = (place: NearbyPlace) => {
    if (!mapInstanceRef.current || !activeProperty) return;
    const bounds = L.latLngBounds([
      [activeProperty.lat, activeProperty.lng],
      [place.lat, place.lng],
    ]);
    mapInstanceRef.current.fitBounds(bounds, { padding: [70, 70], maxZoom: 16 });
  };

  return (
    <div
      style={{
        position: 'relative',
        background: '#e5e7eb',
        borderRadius: '18px',
        border: '1px solid #cbd5e1',
        overflow: 'hidden',
        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
      }}
    >
      <style>{`
        .custom-green-google-pin:hover > div {
          transform: translateY(-5px) scale(1.12) !important;
        }
        .google-style-street-tiles .leaflet-tile-pane {
          filter: contrast(1.03) saturate(1.12);
        }
      `}</style>

      {/* Google Maps Style Floating Pill Search Bar (Top Left) */}
      <div
        style={{
          position: 'absolute',
          top: '14px',
          left: '14px',
          right: '14px',
          zIndex: 500,
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          alignItems: 'center',
          pointerEvents: 'none',
        }}
      >
        <form
          onSubmit={handleLocationSearch}
          style={{
            flex: 1,
            maxWidth: '420px',
            minWidth: '220px',
            display: 'flex',
            alignItems: 'center',
            background: '#ffffff',
            padding: '6px 8px 6px 14px',
            borderRadius: '999px',
            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.16)',
            pointerEvents: 'auto',
          }}
        >
          <input
            type="text"
            placeholder="නගරය හෝ පාර සොයන්න (උදා: Kandy, Peradeniya)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              background: 'transparent',
              fontSize: '13.5px',
              color: '#1e293b',
              outline: 'none',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                padding: '0 6px',
                fontSize: '14px',
              }}
            >
              ✕
            </button>
          )}
          <button
            type="submit"
            disabled={searching}
            style={{
              background: '#059669',
              color: '#ffffff',
              border: 'none',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              fontSize: '13px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="Search location"
          >
            {searching ? '…' : '🔍'}
          </button>
        </form>
      </div>

      {/* Leaflet Map Canvas */}
      <div
        ref={mapContainerRef}
        className={layerMode === 'street' ? 'google-style-street-tiles' : ''}
        style={{ width: '100%', height: '560px', zIndex: 1 }}
      />

      {/* Google Maps Style Bottom-Left Layer Switcher Thumbnail */}
      {!activeProperty && (
        <button
          type="button"
          onClick={() => setLayerMode((prev) => (prev === 'street' ? 'satellite' : 'street'))}
          style={{
            position: 'absolute',
            bottom: '18px',
            left: '16px',
            zIndex: 500,
            width: '76px',
            height: '76px',
            borderRadius: '12px',
            border: '2.5px solid #ffffff',
            boxShadow: '0 4px 14px rgba(0, 0, 0, 0.28)',
            cursor: 'pointer',
            overflow: 'hidden',
            padding: 0,
            background: layerMode === 'street' ? '#1e3a2f' : '#e2e8f0',
          }}
          title={layerMode === 'street' ? 'Switch to Satellite View' : 'Switch to Map View'}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              backgroundImage:
                layerMode === 'street'
                  ? 'radial-gradient(circle at 30% 30%, #2d5a43, #14281d)'
                  : 'linear-gradient(135deg, #f8fafc 25%, #fde68a 25%, #fde68a 32%, #bbf7d0 32%, #bae6fd 75%)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
            }}
          >
            <span
              style={{
                background: 'rgba(15, 23, 42, 0.78)',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: 700,
                padding: '3px 0',
                width: '100%',
                textAlign: 'center',
              }}
            >
              {layerMode === 'street' ? '🛰️ Satellite' : '🗺️ Map'}
            </span>
          </div>
        </button>
      )}

      {/* Google Maps Style Bottom-Right Controls */}
      <div
        style={{
          position: 'absolute',
          bottom: '22px',
          right: '14px',
          zIndex: 500,
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <button
          type="button"
          onClick={handleNearMe}
          title="My Location (Near Me)"
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: '#ffffff',
            border: 'none',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
            cursor: 'pointer',
            fontSize: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#059669',
          }}
        >
          🎯
        </button>

        <div
          style={{
            background: '#ffffff',
            borderRadius: '10px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <button
            type="button"
            onClick={handleZoomIn}
            title="Zoom in"
            style={{
              width: '38px',
              height: '36px',
              background: '#ffffff',
              border: 'none',
              borderBottom: '1px solid #e2e8f0',
              fontSize: '18px',
              fontWeight: 700,
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            +
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            title="Zoom out"
            style={{
              width: '38px',
              height: '36px',
              background: '#ffffff',
              border: 'none',
              fontSize: '18px',
              fontWeight: 700,
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            −
          </button>
        </div>
      </div>

      {/* Floating Bottom Property + Nearby Places Card */}
      {activeProperty && (
        <div
          style={{
            position: 'absolute',
            bottom: '16px',
            left: '16px',
            zIndex: 500,
            maxWidth: '410px',
            width: 'calc(100% - 76px)',
            background: 'rgba(255, 255, 255, 0.98)',
            backdropFilter: 'blur(12px)',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 12px 28px rgba(15, 23, 42, 0.2)',
            padding: '13px',
          }}
        >
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            {activeProperty.image_url && (
              <img
                src={activeProperty.image_url}
                alt={activeProperty.title}
                style={{
                  width: '78px',
                  height: '78px',
                  borderRadius: '10px',
                  objectFit: 'cover',
                  flexShrink: 0,
                }}
              />
            )}

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                <span style={{ fontSize: '15px', fontWeight: 800, color: '#059669' }}>
                  Rs. {Number(activeProperty.price).toLocaleString()}
                  <span style={{ fontSize: '11px', fontWeight: 500, color: '#64748b' }}> / mo</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveProperty(null)}
                  aria-label="Close preview"
                  style={{
                    background: '#f1f5f9',
                    color: '#475569',
                    border: 'none',
                    borderRadius: '6px',
                    width: '22px',
                    height: '22px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  ✕
                </button>
              </div>

              <div
                style={{
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: '#0f172a',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  marginTop: '2px',
                }}
              >
                {activeProperty.title}
              </div>

              <div style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 8px 0' }}>
                📍 {activeProperty.city || activeProperty.district}
              </div>

              <div style={{ display: 'flex', gap: '6px' }}>
                <a
                  href={`/property/${activeProperty.id}`}
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    background: '#0f172a',
                    color: '#ffffff',
                    padding: '6px 8px',
                    borderRadius: '7px',
                    textDecoration: 'none',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  View Ad
                </a>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${activeProperty.lat},${activeProperty.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    background: '#ecfdf5',
                    color: '#047857',
                    border: '1px solid #a7f3d0',
                    padding: '6px 8px',
                    borderRadius: '7px',
                    textDecoration: 'none',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                >
                  Google Maps ↗
                </a>
              </div>
            </div>
          </div>

          {/* Nearby Essential Facilities Section */}
          <div
            style={{
              marginTop: '10px',
              paddingTop: '10px',
              borderTop: '1px solid #f1f5f9',
            }}
          >
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '6px' }}>
              🧭 අවට ඇති වැදගත් පහසුකම් (1.5 km ඇතුළත):
            </div>

            {loadingNearby ? (
              <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                ⏳ Station, Bus Stop, Supermarket සොයමින් පවතී...
              </div>
            ) : nearbyPlaces.length === 0 ? (
              <div style={{ fontSize: '11.5px', color: '#94a3b8' }}>
                මෙම ස්ථානය අවට දත්ත හමු නොවීය.
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {nearbyPlaces.map((place) => (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => focusNearbyPlace(place)}
                    title={`${place.name} (${formatDistance(place.distanceMeters)}) - සිතියමේ පෙන්වන්න`}
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      padding: '4px 8px',
                      fontSize: '11.5px',
                      color: '#1e293b',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      maxWidth: '100%',
                    }}
                  >
                    <span>{place.icon}</span>
                    <span
                      style={{
                        fontWeight: 600,
                        maxWidth: '120px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {place.name}
                    </span>
                    <span style={{ color: '#059669', fontWeight: 700 }}>
                      ({formatDistance(place.distanceMeters)})
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}