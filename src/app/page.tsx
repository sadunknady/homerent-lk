'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';

const cityCoordinates: Record<string, { top: string; left: string }> = {
  Kandy: { top: '48%', left: '54%' },
  Colombo: { top: '68%', left: '36%' },
  Negombo: { top: '56%', left: '34%' },
  Galle: { top: '84%', left: '43%' },
  Kurunegala: { top: '46%', left: '44%' },
  Matara: { top: '87%', left: '51%' },
  Gampaha: { top: '62%', left: '38%' },
};

export default function Home() {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [myAdsCount, setMyAdsCount] = useState<number>(0);
  const [mounted, setMounted] = useState(false);

  const searchBarRef = useRef<HTMLDivElement>(null);

  // Search States
  const [purpose, setPurpose] = useState('Rent');
  const [location, setLocation] = useState('All Sri Lanka');
  const [propType, setPropType] = useState('All Types');
  const [selectedBeds, setSelectedBeds] = useState('Any');
  const [selectedBaths, setSelectedBaths] = useState('Any');
  const [maxPrice, setMaxPrice] = useState('Any Price');

  // Filter & View States
  const [furnishFilter, setFurnishFilter] = useState('All');
  const [sortBy, setSortBy] = useState('Popular');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  // Selected Property in Map Side Panel
  const [selectedMapProperty, setSelectedMapProperty] = useState<any | null>(null);

  const fetchMyAdsCount = async (email: string) => {
    const { count, error } = await supabase
      .from('properties')
      .select('*', { count: 'exact', head: true })
      .eq('user_email', email);

    if (!error && count !== null) {
      setMyAdsCount(count);
    } else {
      setMyAdsCount(0);
    }
  };

  useEffect(() => {
    setMounted(true);

    supabase.auth.getUser().then(({ data }) => {
      const currentUser = data.user;
      setUser(currentUser);
      if (currentUser?.email) {
        fetchMyAdsCount(currentUser.email);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser?.email) {
        fetchMyAdsCount(currentUser.email);
      } else {
        setMyAdsCount(0);
      }
    });

    const handleClickOutside = (event: MouseEvent) => {
      if (searchBarRef.current && !searchBarRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    const fetchProperties = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (!error && data) {
        const formatted = data.map((item, idx) => {
          const coords = cityCoordinates[item.city] || { top: '52%', left: '48%' };
          const offsetTop = `calc(${coords.top} + ${(idx % 3) * 14 - 14}px)`;
          const offsetLeft = `calc(${coords.left} + ${(idx % 2) * 16 - 8}px)`;

          return {
            ...item,
            mapTop: offsetTop,
            mapLeft: offsetLeft,
            shortPrice:
              item.price >= 1000
                ? `Rs. ${Math.round(item.price / 1000)}k`
                : `Rs. ${item.price}`,
            mainImage:
              item.images && item.images.length > 0
                ? item.images[0]
                : 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=700&q=80',
          };
        });

        setProperties(formatted);
        if (formatted.length > 0) {
          setSelectedMapProperty(formatted[0]);
        }
      }
      setLoading(false);
    };

    fetchProperties();

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      authListener.subscription.unsubscribe();
    };
  }, []);

  const toggleMenu = (menuName: string) => {
    setOpenMenu(openMenu === menuName ? null : menuName);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setMyAdsCount(0);
  };

  const filteredProperties = properties
    .filter((item) => {
      if (location !== 'All Sri Lanka' && item.city !== location) return false;
      if (propType !== 'All Types' && item.prop_type !== propType) return false;
      if (furnishFilter !== 'All' && item.furnishing !== furnishFilter) return false;
      if (selectedBeds !== 'Any' && String(item.beds) !== selectedBeds) return false;
      if (selectedBaths !== 'Any' && String(item.baths) !== selectedBaths) return false;

      if (maxPrice === 'Up to Rs. 25,000' && item.price > 25000) return false;
      if (maxPrice === 'Up to Rs. 50,000' && item.price > 50000) return false;
      if (maxPrice === 'Up to Rs. 100,000' && item.price > 100000) return false;
      if (maxPrice === 'Up to Rs. 200,000' && item.price > 200000) return false;

      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'Lowest Price') return a.price - b.price;
      if (sortBy === 'Highest Price') return b.price - a.price;
      return 0;
    });

  return (
    <div style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      {/* Custom Styles */}
      <style>{`
        .custom-logo-img {
          height: 90px !important;
          max-height: 90px !important;
          width: auto !important;
          object-fit: contain !important;
        }
        .main-portal-grid {
          display: grid !important;
          grid-template-columns: 3fr 1fr !important;
          gap: 24px !important;
          align-items: start;
        }
        .properties-3col-grid {
          display: grid !important;
          grid-template-columns: repeat(3, 1fr) !important;
          gap: 20px !important;
        }
        @media (max-width: 1024px) {
          .main-portal-grid {
            grid-template-columns: 1fr !important;
          }
          .properties-3col-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
          .header-center-brand {
            display: none !important;
          }
        }
        @media (max-width: 768px) {
          .properties-3col-grid {
            grid-template-columns: 1fr !important;
          }
          .custom-logo-img {
            height: 65px !important;
            max-height: 65px !important;
          }
        }
      `}</style>

      {/* 0. Testing Banner */}
      <div
        style={{
          backgroundColor: '#1e293b',
          color: '#fcd34d',
          fontSize: '13px',
          padding: '6px 16px',
          textAlign: 'center',
          fontWeight: 500,
          borderBottom: '1px solid #334155',
        }}
      >
        🚧 HomeRent.lk වෙබ් අඩවිය මේ දිනවල යාවත්කාලීන (Testing) කරමින් පවතී — ඉතා ඉක්මනින් සම්පූර්ණ සේවාවන් සමඟින් ඔබ වෙත!
      </div>

      {/* 1. Dark Header with Logo on Left, Centered Large Brand Name & Slogan */}
      <header
        style={{
          backgroundColor: '#0f172a',
          borderBottom: '1px solid #1e293b',
          padding: '6px 0',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '0 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* Left: Logo Only */}
          <a
            href="/"
            style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}
          >
            <img
              src="/logo.png"
              alt="HomeRent.lk Logo"
              className="custom-logo-img"
            />
          </a>

          {/* Center: Larger Brand Name + Slogan */}
          <div
            className="header-center-brand"
            style={{
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                color: '#ffffff',
                fontSize: '22px',
                fontWeight: 400,
                letterSpacing: '0.6px',
                lineHeight: '1.15',
              }}
            >
              HomeRent.lk
            </span>
            <span
              style={{
                color: '#34d399',
                fontSize: '13.5px',
                fontWeight: 500,
                marginTop: '3px',
              }}
            >
              Find Your Perfect Home in Sri Lanka
            </span>
          </div>

          {/* Right: Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {mounted &&
              (user ? (
                <>
                  {myAdsCount > 0 && (
                    <a
                      href="/my-ads"
                      style={{
                        textDecoration: 'none',
                        background: '#1e293b',
                        color: '#60a5fa',
                        border: '1px solid #334155',
                        padding: '7px 12px',
                        borderRadius: '8px',
                        fontSize: '13.5px',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <span>📋 My Ads</span>
                      <span
                        style={{
                          background: '#ef4444',
                          color: '#ffffff',
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: '999px',
                          lineHeight: 1.2,
                        }}
                      >
                        {myAdsCount}
                      </span>
                    </a>
                  )}
                  <button
                    onClick={handleSignOut}
                    style={{
                      background: '#ffffff',
                      color: '#0f172a',
                      border: '1px solid #cbd5e1',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                    }}
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <a
                  href="/signin"
                  style={{
                    textDecoration: 'none',
                    background: '#1e293b',
                    color: '#e2e8f0',
                    border: '1px solid #334155',
                    padding: '7px 14px',
                    borderRadius: '8px',
                    fontSize: '13.5px',
                    fontWeight: 600,
                  }}
                >
                  Sign In
                </a>
              ))}
            <a
              href="/post-ad"
              style={{
                textDecoration: 'none',
                backgroundColor: '#059669',
                color: '#ffffff',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '13.5px',
                fontWeight: 600,
                boxShadow: '0 2px 4px rgba(5, 150, 105, 0.3)',
              }}
            >
              + Post Ad Free
            </a>
          </div>
        </div>
      </header>

      {/* 2. Top Search Bar */}
      <div className="bayut-search-section" ref={searchBarRef} style={{ padding: '12px 0' }}>
        <div className="bayut-search-container">
          {/* Purpose */}
          <div className="dropdown-wrapper" style={{ maxWidth: '140px' }}>
            <div
              className={`dropdown-trigger ${openMenu === 'purpose' ? 'active' : ''}`}
              onClick={() => toggleMenu('purpose')}
            >
              <div className="trigger-text">
                <span className="label">Purpose</span>
                <span className="value">{purpose}</span>
              </div>
              <span className="chevron-icon">▼</span>
            </div>
            {openMenu === 'purpose' && (
              <div className="dropdown-popup">
                <div className="popup-option-list">
                  {['Rent', 'Buy (Coming Soon)'].map((item) => (
                    <div
                      key={item}
                      className={`option-item ${purpose === item ? 'selected' : ''}`}
                      onClick={() => {
                        setPurpose(item);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{item}</span>
                      {purpose === item && <span>✓</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Location */}
          <div className="dropdown-wrapper">
            <div
              className={`dropdown-trigger ${openMenu === 'location' ? 'active' : ''}`}
              onClick={() => toggleMenu('location')}
            >
              <div className="trigger-text">
                <span className="label">Location</span>
                <span className="value">{location}</span>
              </div>
              <span className="chevron-icon">▼</span>
            </div>
            {openMenu === 'location' && (
              <div className="dropdown-popup">
                <p className="popup-section-title">Select City</p>
                <div className="popup-option-list">
                  {[
                    'All Sri Lanka',
                    'Kandy',
                    'Colombo',
                    'Negombo',
                    'Galle',
                    'Kurunegala',
                    'Matara',
                    'Gampaha',
                  ].map((city) => (
                    <div
                      key={city}
                      className={`option-item ${location === city ? 'selected' : ''}`}
                      onClick={() => {
                        setLocation(city);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{city}</span>
                      {location === city && <span>✓</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Property Type */}
          <div className="dropdown-wrapper">
            <div
              className={`dropdown-trigger ${openMenu === 'type' ? 'active' : ''}`}
              onClick={() => toggleMenu('type')}
            >
              <div className="trigger-text">
                <span className="label">Property Type</span>
                <span className="value">{propType}</span>
              </div>
              <span className="chevron-icon">▼</span>
            </div>
            {openMenu === 'type' && (
              <div className="dropdown-popup">
                <p className="popup-section-title">Property Type</p>
                <div className="popup-option-list">
                  {['All Types', 'House', 'Annex', 'Apartment', 'Boarding / Room'].map((type) => (
                    <div
                      key={type}
                      className={`option-item ${propType === type ? 'selected' : ''}`}
                      onClick={() => {
                        setPropType(type);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{type}</span>
                      {propType === type && <span>✓</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Beds & Baths */}
          <div className="dropdown-wrapper">
            <div
              className={`dropdown-trigger ${openMenu === 'beds' ? 'active' : ''}`}
              onClick={() => toggleMenu('beds')}
            >
              <div className="trigger-text">
                <span className="label">Beds & Baths</span>
                <span className="value">
                  {selectedBeds === 'Any' && selectedBaths === 'Any'
                    ? 'Any Beds & Baths'
                    : `${selectedBeds} Beds, ${selectedBaths} Baths`}
                </span>
              </div>
              <span className="chevron-icon">▼</span>
            </div>
            {openMenu === 'beds' && (
              <div className="dropdown-popup wide-popup">
                <p className="popup-section-title">Beds</p>
                <div className="popup-grid">
                  <button
                    className={`pill-btn wide ${selectedBeds === 'Studio' ? 'selected' : ''}`}
                    onClick={() => setSelectedBeds('Studio')}
                  >
                    Studio
                  </button>
                  {['1', '2', '3', '4', '5+'].map((num) => (
                    <button
                      key={num}
                      className={`pill-btn ${selectedBeds === num ? 'selected' : ''}`}
                      onClick={() => setSelectedBeds(num)}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                <p className="popup-section-title">Baths</p>
                <div className="popup-grid">
                  {['1', '2', '3', '4+'].map((num) => (
                    <button
                      key={num}
                      className={`pill-btn ${selectedBaths === num ? 'selected' : ''}`}
                      onClick={() => setSelectedBaths(num)}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                <div className="popup-actions">
                  <button
                    className="btn-reset"
                    onClick={() => {
                      setSelectedBeds('Any');
                      setSelectedBaths('Any');
                    }}
                  >
                    Reset
                  </button>
                  <button className="btn-done" onClick={() => setOpenMenu(null)}>
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Max Price */}
          <div className="dropdown-wrapper">
            <div
              className={`dropdown-trigger ${openMenu === 'price' ? 'active' : ''}`}
              onClick={() => toggleMenu('price')}
            >
              <div className="trigger-text">
                <span className="label">Max Price (LKR)</span>
                <span className="value">{maxPrice}</span>
              </div>
              <span className="chevron-icon">▼</span>
            </div>
            {openMenu === 'price' && (
              <div className="dropdown-popup right-align">
                <p className="popup-section-title">Monthly Budget</p>
                <div className="popup-option-list">
                  {[
                    'Any Price',
                    'Up to Rs. 25,000',
                    'Up to Rs. 50,000',
                    'Up to Rs. 100,000',
                    'Up to Rs. 200,000',
                  ].map((price) => (
                    <div
                      key={price}
                      className={`option-item ${maxPrice === price ? 'selected' : ''}`}
                      onClick={() => {
                        setMaxPrice(price);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{price}</span>
                      {maxPrice === price && <span>✓</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button className="btn-bayut-search" onClick={() => setOpenMenu(null)}>
            Find
          </button>
        </div>
      </div>

      {/* 3. Main 3+1 Column Portal Layout */}
      <main className="main-content" style={{ maxWidth: '1280px', margin: '16px auto 20px auto', padding: '0 20px' }}>
        <div className="main-portal-grid">
          {/* LEFT 3 COLUMNS: Filters + Results + Properties */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                marginBottom: '12px',
              }}
            >
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {['All', 'Furnished', 'Unfurnished'].map((tab) => (
                  <button
                    key={tab}
                    className={`tab-btn ${furnishFilter === tab ? 'active' : ''}`}
                    onClick={() => setFurnishFilter(tab)}
                    style={{
                      padding: '6px 14px',
                      fontSize: '13.5px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ position: 'relative' }}>
                  <button
                    className="bayut-sort-btn"
                    onClick={() => toggleMenu('sort')}
                    style={{
                      padding: '6px 12px',
                      fontSize: '13.5px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <line x1="3" y1="6" x2="21" y2="6" />
                      <line x1="3" y1="12" x2="15" y2="12" />
                      <line x1="3" y1="18" x2="9" y2="18" />
                    </svg>
                    <span>{sortBy}</span>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M7 10l5 5 5-5z" />
                    </svg>
                  </button>

                  {openMenu === 'sort' && (
                    <div className="dropdown-popup right-align" style={{ minWidth: '180px', top: '100%', right: 0, zIndex: 10 }}>
                      <div className="popup-option-list">
                        {['Popular', 'Lowest Price', 'Highest Price'].map((option) => (
                          <div
                            key={option}
                            className={`option-item ${sortBy === option ? 'selected' : ''}`}
                            onClick={() => {
                              setSortBy(option);
                              setOpenMenu(null);
                            }}
                          >
                            <span>{option}</span>
                            {sortBy === option && <span>✓</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', background: '#e2e8f0', borderRadius: '6px', padding: '2px', gap: '2px' }}>
                  <button
                    onClick={() => setViewMode('list')}
                    style={{
                      padding: '5px 12px',
                      fontSize: '13.5px',
                      border: 'none',
                      background: viewMode === 'list' ? '#ffffff' : 'transparent',
                      color: viewMode === 'list' ? '#0f172a' : '#64748b',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontWeight: 600,
                      boxShadow: viewMode === 'list' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                    }}
                  >
                    List
                  </button>

                  <button
                    onClick={() => setViewMode('map')}
                    style={{
                      padding: '5px 12px',
                      fontSize: '13.5px',
                      border: 'none',
                      background: viewMode === 'map' ? '#ffffff' : 'transparent',
                      color: viewMode === 'map' ? '#0f172a' : '#64748b',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontWeight: 600,
                      boxShadow: viewMode === 'map' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                    }}
                  >
                    Map
                  </button>
                </div>
              </div>
            </div>

            <p className="results-info" style={{ fontSize: '14.5px', fontWeight: 600, color: '#334155', marginBottom: '14px' }}>
              Properties for Rent in {location} ({filteredProperties.length} results)
            </p>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
                Loading properties from HomeRent.lk...
              </div>
            ) : filteredProperties.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '60px 20px',
                  background: '#ffffff',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                }}
              >
                <h3 style={{ margin: '0 0 8px 0', color: '#0f172a' }}>No properties found</h3>
                <p style={{ margin: '0 0 20px 0', fontSize: '14px', color: '#64748b' }}>
                  Be the first to list a property in this category or reset your filters.
                </p>
                <a
                  href="/post-ad"
                  style={{
                    textDecoration: 'none',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    padding: '10px 20px',
                    borderRadius: '8px',
                    fontWeight: 600,
                    display: 'inline-block',
                  }}
                >
                  + Post Ad Free
                </a>
              </div>
            ) : viewMode === 'map' ? (
              /* Split-Screen Map View */
              <div className="map-split-container">
                <div className="map-canvas-box">
                  <iframe
                    title="Sri Lanka Map"
                    className="map-iframe-bg"
                    src="https://www.openstreetmap.org/export/embed.html?bbox=79.5%2C5.8%2C81.9%2C9.9&layer=mapnik"
                  />

                  {filteredProperties.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`map-price-pin ${selectedMapProperty?.id === item.id ? 'active' : ''}`}
                      style={{ top: item.mapTop, left: item.mapLeft }}
                      onClick={() => setSelectedMapProperty(item)}
                    >
                      <span>🏠</span>
                      <span>{item.shortPrice}</span>
                    </button>
                  ))}
                </div>

                {selectedMapProperty && (
                  <div className="map-side-panel">
                    <div className="side-panel-header">
                      <span>📍 Selected Property Preview</span>
                      <span style={{ color: '#059669', fontWeight: 600 }}>
                        {selectedMapProperty.prop_type} • {selectedMapProperty.furnishing}
                      </span>
                    </div>

                    <img
                      src={selectedMapProperty.mainImage}
                      alt={selectedMapProperty.title}
                      className="side-panel-img"
                    />

                    <div className="side-panel-body">
                      <p className="card-price" style={{ fontSize: '22px' }}>
                        Rs. {Number(selectedMapProperty.price).toLocaleString()} <span>/ month</span>
                      </p>

                      <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
                        {selectedMapProperty.title}
                      </h3>

                      <p className="card-location" style={{ margin: 0 }}>
                        📍 {selectedMapProperty.address}, {selectedMapProperty.city}
                      </p>

                      <div className="side-panel-specs">
                        <span>🛏️ {selectedMapProperty.beds} Beds</span>
                        <span>🚿 {selectedMapProperty.baths} Baths</span>
                        <span>📐 {selectedMapProperty.area}</span>
                      </div>

                      <p style={{ fontSize: '13.5px', lineHeight: '1.6', color: '#64748b', margin: 0 }}>
                        {selectedMapProperty.description}
                      </p>

                      <a href={`/property/${selectedMapProperty.id}`} className="btn-view-full-ad">
                        View Full Details & Contact →
                      </a>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* 3-Column Property Grid */
              <div className="properties-3col-grid">
                {filteredProperties.map((item) => (
                  <a
                    href={`/property/${item.id}`}
                    key={item.id}
                    className="property-card"
                    style={{
                      textDecoration: 'none',
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div className="card-image-wrap" style={{ position: 'relative', height: '190px' }}>
                      <img
                        src={item.mainImage}
                        alt={item.title}
                        className="card-image"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <span
                        className="card-badge"
                        style={{
                          position: 'absolute',
                          top: '10px',
                          left: '10px',
                          backgroundColor: 'rgba(15, 23, 42, 0.85)',
                          color: '#ffffff',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 600,
                        }}
                      >
                        {item.prop_type} • {item.furnishing}
                      </span>
                    </div>

                    <div className="card-body" style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <p className="card-price" style={{ fontSize: '18px', fontWeight: 700, color: '#059669', margin: '0 0 4px 0' }}>
                        Rs. {Number(item.price).toLocaleString()}{' '}
                        <span style={{ fontSize: '12px', fontWeight: 400, color: '#64748b' }}>/ mo</span>
                      </p>
                      <h3 className="card-title" style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', margin: '0 0 4px 0' }}>
                        {item.title}
                      </h3>
                      <p className="card-location" style={{ fontSize: '13px', color: '#64748b', margin: '0 0 10px 0' }}>
                        📍 {item.address}, {item.city}
                      </p>

                      <div
                        className="card-footer"
                        style={{
                          marginTop: 'auto',
                          paddingTop: '10px',
                          borderTop: '1px solid #f1f5f9',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '12px',
                          color: '#475569',
                          fontWeight: 500,
                        }}
                      >
                        <span>🛏️ {item.beds} Beds</span>
                        <span>🚿 {item.baths} Baths</span>
                        <span>📐 {item.area}</span>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT 1 COLUMN: Sidebar */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Box 1: Free Post Ad Promotion */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                padding: '16px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                textAlign: 'center',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#059669',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                ⭐ Featured on HomeRent.lk
              </span>
              <div
                style={{
                  background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                  color: '#ffffff',
                  borderRadius: '8px',
                  padding: '22px 16px',
                  marginTop: '12px',
                }}
              >
                <h4 style={{ margin: '0 0 8px 0', fontSize: '17px', fontWeight: 700 }}>
                  ඔබේ නිවස ඉක්මනින් කුලියට දීමට අවශ්‍යද?
                </h4>
                <p style={{ fontSize: '13px', margin: '0 0 16px 0', opacity: 0.9, lineHeight: '1.5' }}>
                  HomeRent.lk හරහා කිසිදු මුදලක් අය නොකර (Free) ඔබේ දැන්වීම අදම පළ කරන්න!
                </p>
                <a
                  href="/post-ad"
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#047857',
                    padding: '8px 16px',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: 700,
                    textDecoration: 'none',
                    display: 'inline-block',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                  }}
                >
                  + දැන්වීමක් දමන්න
                </a>
              </div>
            </div>

            {/* Box 2: Commercial / Business Ad Banner Space with Hotline 071 150 5481 */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                padding: '16px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                textAlign: 'center',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#94a3b8',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                📢 Advertise Here
              </span>
              <div
                style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                  color: '#ffffff',
                  borderRadius: '8px',
                  padding: '22px 16px',
                  marginTop: '12px',
                  border: '1px solid #334155',
                }}
              >
                <h4 style={{ margin: '0 0 8px 0', fontSize: '17px', fontWeight: 700, color: '#fcd34d' }}>
                  ඔබගේ වෙළඳ දැන්වීමත් මෙහි පළ කරගන්න!
                </h4>
                <p style={{ fontSize: '13px', margin: '0 0 14px 0', color: '#e2e8f0', lineHeight: '1.5' }}>
                  ඔබේ ව්‍යාපාරය දහස් ගණනක් වෙත ගෙන යාමට දැන්ම අපගේ නියෝජිතයෙකු අමතන්න.
                </p>
                <div
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    padding: '8px',
                    borderRadius: '6px',
                    marginBottom: '14px',
                    fontSize: '14px',
                    fontWeight: 700,
                    color: '#34d399',
                  }}
                >
                  📞 Hotline: 071 150 5481
                </div>
                <a
                  href="tel:0711505481"
                  style={{
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    padding: '9px 18px',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: 700,
                    textDecoration: 'none',
                    display: 'inline-block',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                  }}
                >
                  දැන්ම අමතන්න
                </a>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* 5. Footer */}
      <footer className="site-footer" style={{ marginTop: '50px', backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0' }}>
        <div className="footer-container">
          <div className="footer-top-row">
            <div className="footer-links-group">
              <a href="#" className="footer-link">ABOUT US</a>
              <span style={{ color: '#cbd5e1' }}>|</span>
              <a href="#" className="footer-link">CAREERS</a>
              <span style={{ color: '#cbd5e1' }}>|</span>
              <a href="#" className="footer-link">CONTACT US</a>
              <span style={{ color: '#cbd5e1' }}>|</span>
              <a href="#" className="footer-link">TERMS & PRIVACY POLICY</a>
            </div>

            <div className="footer-social-group">
              <a href="#" className="social-icon-btn" aria-label="Facebook">
                <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
              </a>
              <a href="#" className="social-icon-btn" aria-label="Twitter">
                <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              <a href="#" className="social-icon-btn" aria-label="LinkedIn">
                <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/></svg>
              </a>
              <a href="#" className="social-icon-btn" aria-label="Instagram">
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
              </a>
              <a href="#" className="social-icon-btn" aria-label="YouTube">
                <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.96C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58zM9.75 15.02V8.98L15.5 12l-5.75 3.02z"/></svg>
              </a>
            </div>
          </div>

          <div className="footer-middle-row">
            <div className="country-selector-box">
              <span>COUNTRY:</span>
              <select className="country-dropdown">
                <option>🇱🇰 Sri Lanka</option>
              </select>
            </div>

            <div className="app-badges-group">
              <img 
                src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg" 
                alt="App Store" 
                className="app-badge-img" 
              />
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" 
                alt="Google Play" 
                className="app-badge-img" 
              />
            </div>
          </div>

          <div className="footer-bottom-row">
            <p>© 2026 HomeRent.lk. All rights reserved.</p>
            <p>Designed for Modern Real Estate in Sri Lanka</p>
          </div>
        </div>
      </footer>
    </div>
  );
}