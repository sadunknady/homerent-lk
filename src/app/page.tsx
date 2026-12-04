'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';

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
  const [agentsList, setAgentsList] = useState<any[]>([]); // 👈 Verified agents ලාගේ ලැයිස්තුව
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [myAdsCount, setMyAdsCount] = useState<number>(0);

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
  const [ownerFilter, setOwnerFilter] = useState<'all' | 'owners' | 'agents'>('all'); // 👈 අලුත් Filter Tab (All / Direct Owners / Verified Agents)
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
    // Auth State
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

    // Fetch Properties and Approved Agents
    const fetchData = async () => {
      setLoading(true);

      // 1. Approved Agents ලා ලබාගැනීම
      const { data: agentsData } = await supabase
        .from('agents')
        .select('*')
        .eq('status', 'approved');
      
      const approvedAgentsMap = new Map();
      if (agentsData) {
        setAgentsList(agentsData);
        agentsData.forEach((ag) => {
          approvedAgentsMap.set(ag.agent_code, ag);
        });
      }

      // 2. Approved Properties ලබාගැනීම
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

          // Agent කෙනෙක්දැයි පරීක්ෂා කිරීම (agent_code මඟින් හෝ agents table එකේ email එක මැච් වීමෙන්)
          const matchedAgent = 
            (item.agent_code && approvedAgentsMap.get(item.agent_code)) || 
            agentsData?.find((ag) => ag.email === item.user_email);

          return {
            ...item,
            isVerifiedAgent: !!matchedAgent,
            agentDetails: matchedAgent || null,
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

    fetchData();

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

  // Filtering Properties
  const filteredProperties = properties
    .filter((item) => {
      if (location !== 'All Sri Lanka' && item.city !== location) return false;
      if (propType !== 'All Types' && item.prop_type !== propType) return false;
      if (furnishFilter !== 'All' && item.furnishing !== furnishFilter) return false;
      if (selectedBeds !== 'Any' && String(item.beds) !== selectedBeds) return false;
      if (selectedBaths !== 'Any' && String(item.baths) !== selectedBaths) return false;

      // Owner / Agent Tab Filter
      if (ownerFilter === 'owners' && item.isVerifiedAgent) return false;
      if (ownerFilter === 'agents' && !item.isVerifiedAgent) return false;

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

      {/* 1. Header */}
      <Header user={user} myAdsCount={myAdsCount} onSignOut={handleSignOut} />

      {/* 2. Top Search Bar */}
      <div className="bayut-search-section" ref={searchBarRef} style={{ padding: '12px 0' }}>
        <div className="bayut-search-container">
          <div className="dropdown-wrapper" style={{ maxWidth: '160px' }}>
            <div className={`dropdown-trigger ${openMenu === 'purpose' ? 'active' : ''}`} onClick={() => toggleMenu('purpose')}>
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
                    <div key={item} className={`option-item ${purpose === item ? 'selected' : ''}`} onClick={() => { setPurpose(item); setOpenMenu(null); }}>
                      <span>{item}</span>
                      {purpose === item && <span>✓</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="dropdown-wrapper">
            <div className={`dropdown-trigger ${openMenu === 'type' ? 'active' : ''}`} onClick={() => toggleMenu('type')}>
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
                    <div key={type} className={`option-item ${propType === type ? 'selected' : ''}`} onClick={() => { setPropType(type); setOpenMenu(null); }}>
                      <span>{type}</span>
                      {propType === type && <span>✓</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="dropdown-wrapper">
            <div className={`dropdown-trigger ${openMenu === 'beds' ? 'active' : ''}`} onClick={() => toggleMenu('beds')}>
              <div className="trigger-text">
                <span className="label">Beds & Baths</span>
                <span className="value">
                  {selectedBeds === 'Any' && selectedBaths === 'Any' ? 'Any Beds & Baths' : `${selectedBeds} Beds, ${selectedBaths} Baths`}
                </span>
              </div>
              <span className="chevron-icon">▼</span>
            </div>
            {openMenu === 'beds' && (
              <div className="dropdown-popup wide-popup">
                <p className="popup-section-title">Beds</p>
                <div className="popup-grid">
                  <button className={`pill-btn wide ${selectedBeds === 'Studio' ? 'selected' : ''}`} onClick={() => setSelectedBeds('Studio')}>Studio</button>
                  {['1', '2', '3', '4', '5+'].map((num) => (
                    <button key={num} className={`pill-btn ${selectedBeds === num ? 'selected' : ''}`} onClick={() => setSelectedBeds(num)}>{num}</button>
                  ))}
                </div>
                <p className="popup-section-title">Baths</p>
                <div className="popup-grid">
                  {['1', '2', '3', '4+'].map((num) => (
                    <button key={num} className={`pill-btn ${selectedBaths === num ? 'selected' : ''}`} onClick={() => setSelectedBaths(num)}>{num}</button>
                  ))}
                </div>
                <div className="popup-actions">
                  <button className="btn-reset" onClick={() => { setSelectedBeds('Any'); setSelectedBaths('Any'); }}>Reset</button>
                  <button className="btn-done" onClick={() => setOpenMenu(null)}>Done</button>
                </div>
              </div>
            )}
          </div>

          <div className="dropdown-wrapper">
            <div className={`dropdown-trigger ${openMenu === 'price' ? 'active' : ''}`} onClick={() => toggleMenu('price')}>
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
                  {['Any Price', 'Up to Rs. 25,000', 'Up to Rs. 50,000', 'Up to Rs. 100,000', 'Up to Rs. 200,000'].map((price) => (
                    <div key={price} className={`option-item ${maxPrice === price ? 'selected' : ''}`} onClick={() => { setMaxPrice(price); setOpenMenu(null); }}>
                      <span>{price}</span>
                      {maxPrice === price && <span>✓</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button className="btn-bayut-search" onClick={() => setOpenMenu(null)}>Find</button>
        </div>
      </div>

      {/* Quick City Filter Bar */}
      <div style={{ maxWidth: '1280px', margin: '10px auto 0 auto', padding: '0 20px' }}>
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '6px' }}>
          {['All Sri Lanka', 'Kandy', 'Colombo', 'Negombo', 'Galle', 'Kurunegala', 'Matara', 'Gampaha'].map((cityName) => (
            <button
              key={cityName}
              onClick={() => setLocation(cityName)}
              style={{
                padding: '6px 14px',
                fontSize: '13px',
                borderRadius: '20px',
                border: location === cityName ? '1px solid #059669' : '1px solid #cbd5e1',
                backgroundColor: location === cityName ? '#059669' : '#ffffff',
                color: location === cityName ? '#ffffff' : '#475569',
                cursor: 'pointer',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                transition: 'all 0.2s',
              }}
            >
              {cityName === 'All Sri Lanka' ? '📍 All Sri Lanka' : cityName}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Main Portal Layout */}
      <main className="main-content" style={{ maxWidth: '1280px', margin: '14px auto 20px auto', padding: '0 20px' }}>
        <div className="main-portal-grid">
          {/* LEFT 3 COLUMNS */}
          <div>
            {/* 👈 අලුත් Owner / Agent Filter Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', background: '#e2e8f0', padding: '4px', borderRadius: '10px', width: 'fit-content' }}>
              <button
                onClick={() => setOwnerFilter('all')}
                style={{
                  padding: '7px 16px',
                  fontSize: '13px',
                  fontWeight: 700,
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  background: ownerFilter === 'all' ? '#0f172a' : 'transparent',
                  color: ownerFilter === 'all' ? '#ffffff' : '#475569',
                  transition: 'all 0.2s',
                }}
              >
                All Ads (සියල්ල)
              </button>
              <button
                onClick={() => setOwnerFilter('owners')}
                style={{
                  padding: '7px 16px',
                  fontSize: '13px',
                  fontWeight: 700,
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  background: ownerFilter === 'owners' ? '#059669' : 'transparent',
                  color: ownerFilter === 'owners' ? '#ffffff' : '#475569',
                  transition: 'all 0.2s',
                }}
              >
                🏠 Direct Owners
              </button>
              <button
                onClick={() => setOwnerFilter('agents')}
                style={{
                  padding: '7px 16px',
                  fontSize: '13px',
                  fontWeight: 700,
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  background: ownerFilter === 'agents' ? '#2563eb' : 'transparent',
                  color: ownerFilter === 'agents' ? '#ffffff' : '#475569',
                  transition: 'all 0.2s',
                }}
              >
                🤝 Verified Agents
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {['All', 'Furnished', 'Unfurnished'].map((tab) => (
                  <button
                    key={tab}
                    className={`tab-btn ${furnishFilter === tab ? 'active' : ''}`}
                    onClick={() => setFurnishFilter(tab)}
                    style={{ padding: '6px 14px', fontSize: '13.5px', borderRadius: '6px', cursor: 'pointer' }}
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
                    style={{ padding: '6px 12px', fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <line x1="3" y1="6" x2="21" y2="6" />
                      <line x1="3" y1="12" x2="15" y2="12" />
                      <line x1="3" y1="18" x2="9" y2="18" />
                    </svg>
                    <span>{sortBy}</span>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z" /></svg>
                  </button>

                  {openMenu === 'sort' && (
                    <div className="dropdown-popup right-align" style={{ minWidth: '180px', top: '100%', right: 0, zIndex: 10 }}>
                      <div className="popup-option-list">
                        {['Popular', 'Lowest Price', 'Highest Price'].map((option) => (
                          <div key={option} className={`option-item ${sortBy === option ? 'selected' : ''}`} onClick={() => { setSortBy(option); setOpenMenu(null); }}>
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
                    style={{ padding: '5px 12px', fontSize: '13.5px', border: 'none', background: viewMode === 'list' ? '#ffffff' : 'transparent', color: viewMode === 'list' ? '#0f172a' : '#64748b', borderRadius: '4px', cursor: 'pointer', fontWeight: 600 }}
                  >
                    List
                  </button>
                  <button
                    onClick={() => setViewMode('map')}
                    style={{ padding: '5px 12px', fontSize: '13.5px', border: 'none', background: viewMode === 'map' ? '#ffffff' : 'transparent', color: viewMode === 'map' ? '#0f172a' : '#64748b', borderRadius: '4px', cursor: 'pointer', fontWeight: 600 }}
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
              <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>Loading properties from HomeRent.lk...</div>
            ) : filteredProperties.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                <h3 style={{ margin: '0 0 8px 0', color: '#0f172a' }}>No properties found</h3>
                <p style={{ margin: '0 0 20px 0', fontSize: '14px', color: '#64748b' }}>Be the first to list a property in this category or reset your filters.</p>
                <a href={user ? '/post-ad' : '/signin'} style={{ textDecoration: 'none', backgroundColor: '#059669', color: '#ffffff', padding: '10px 20px', borderRadius: '8px', fontWeight: 600, display: 'inline-block' }}>+ Post Ad Free</a>
              </div>
            ) : viewMode === 'map' ? (
              <div className="map-split-container">
                <div className="map-canvas-box">
                  <iframe title="Sri Lanka Map" className="map-iframe-bg" src="https://www.openstreetmap.org/export/embed.html?bbox=79.5%2C5.8%2C81.9%2C9.9&layer=mapnik" />
                  {filteredProperties.map((item) => (
                    <button key={item.id} type="button" className={`map-price-pin ${selectedMapProperty?.id === item.id ? 'active' : ''}`} style={{ top: item.mapTop, left: item.mapLeft }} onClick={() => setSelectedMapProperty(item)}>
                      <span>🏠</span>
                      <span>{item.shortPrice}</span>
                    </button>
                  ))}
                </div>

                {selectedMapProperty && (
                  <div className="map-side-panel">
                    <div className="map-side-panel-content">
                      <div className="side-panel-header">
                        <span>📍 Selected Property Preview</span>
                        <span style={{ color: '#059669', fontWeight: 600 }}>{selectedMapProperty.prop_type}</span>
                      </div>
                      <img src={selectedMapProperty.mainImage} alt={selectedMapProperty.title} className="side-panel-img" />
                      <div className="side-panel-body">
                        <p className="card-price" style={{ fontSize: '22px' }}>Rs. {Number(selectedMapProperty.price).toLocaleString()} <span>/ month</span></p>
                        <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>{selectedMapProperty.title}</h3>
                        <p className="card-location" style={{ margin: 0 }}>📍 {selectedMapProperty.address}, {selectedMapProperty.city}</p>
                        <a href={`/property/${selectedMapProperty.id}`} className="btn-view-full-ad">View Full Details & Contact →</a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Property Grid with Verified Agent Badge */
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
                      <img src={item.mainImage} alt={item.title} className="card-image" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <span className="card-badge" style={{ position: 'absolute', top: '10px', left: '10px', backgroundColor: 'rgba(15, 23, 42, 0.85)', color: '#ffffff', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 600 }}>
                        {item.prop_type} • {item.furnishing}
                      </span>

                      {/* 👈 Verified Agent Badge on Card */}
                      {item.isVerifiedAgent && (
                        <span style={{ position: 'absolute', top: '10px', right: '10px', backgroundColor: '#059669', color: '#ffffff', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, boxShadow: '0 2px 4px rgba(0,0,0,0.15)' }}>
                          ✅ Verified Agent {item.agentDetails?.agent_code ? `(${item.agentDetails.agent_code})` : ''}
                        </span>
                      )}
                    </div>

                    <div className="card-body" style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <p className="card-price" style={{ fontSize: '18px', fontWeight: 700, color: '#059669', margin: '0 0 4px 0' }}>
                        Rs. {Number(item.price).toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 400, color: '#64748b' }}>/ mo</span>
                      </p>
                      <h3 className="card-title" style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', margin: '0 0 4px 0' }}>{item.title}</h3>
                      <p className="card-location" style={{ fontSize: '13px', color: '#64748b', margin: '0 0 10px 0' }}>📍 {item.address}, {item.city}</p>

                      <div className="card-footer" style={{ marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#475569', fontWeight: 500 }}>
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
            <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '16px', boxShadow: '0 2px 6px rgba(0,0,0,0.04)', textAlign: 'center' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.5px' }}>⭐ Featured on HomeRent.lk</span>
              <div style={{ background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: '#ffffff', borderRadius: '8px', padding: '22px 16px', marginTop: '12px' }}>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '17px', fontWeight: 700 }}>ඔබේ නිවස ඉක්මනින් කුලියට දීමට අවශ්‍යද?</h4>
                <p style={{ fontSize: '13px', margin: '0 0 16px 0', opacity: 0.9, lineHeight: '1.5' }}>HomeRent.lk හරහා කිසිදු මුදලක් අය නොකර (Free) ඔබේ දැන්වීම අදම පළ කරන්න!</p>
                <a href={user ? '/post-ad' : '/signin'} style={{ backgroundColor: '#ffffff', color: '#047857', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 700, textDecoration: 'none', display: 'inline-block', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>+ දැන්වීමක් දමන්න</a>
              </div>
            </div>

            <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '16px', boxShadow: '0 2px 6px rgba(0,0,0,0.04)', textAlign: 'center' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>📢 Advertise Here</span>
              <div style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', color: '#ffffff', borderRadius: '8px', padding: '22px 16px', marginTop: '12px', border: '1px solid #334155' }}>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '17px', fontWeight: 700, color: '#fcd34d' }}>ඔබගේ වෙළඳ දැන්වීමත් මෙහි පළ කරගන්න!</h4>
                <p style={{ fontSize: '13px', margin: '0 0 14px 0', color: '#e2e8f0', lineHeight: '1.5' }}>ඔබේ ව්‍යාපාරය දහස් ගණනක් වෙත ගෙන යාමට දැන්ම අපගේ නියෝජිතයෙකු අමතන්න.</p>
                <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)', padding: '8px', borderRadius: '6px', marginBottom: '14px', fontSize: '14px', fontWeight: 700, color: '#34d399' }}>📞 Hotline: 071 150 5481</div>
                <a href="tel:0711505481" style={{ backgroundColor: '#059669', color: '#ffffff', padding: '9px 18px', borderRadius: '6px', fontSize: '13px', fontWeight: 700, textDecoration: 'none', display: 'inline-block', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>දැන්ම අමතන්න</a>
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
              <a href="#" className="social-icon-btn">FB</a>
              <a href="#" className="social-icon-btn">TW</a>
              <a href="#" className="social-icon-btn">IN</a>
            </div>
          </div>
          <div className="footer-bottom-row">
            <p>© 2026 HomeRent.lk. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}