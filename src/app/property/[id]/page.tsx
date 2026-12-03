'use client';
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';

export default function PropertyDetailPage() {
  const params = useParams();
  const router = useRouter();
  
  const propertyId = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const [property, setProperty] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showFullNumber, setShowFullNumber] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // User & My Ads Count for Common Header
  const [user, setUser] = useState<any>(null);
  const [myAdsCount, setMyAdsCount] = useState<number>(0);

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
    // Check logged-in user for Header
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

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setMyAdsCount(0);
  };

  useEffect(() => {
    if (!propertyId) return;

    let isMounted = true;

    const fetchPropertyDetails = async () => {
      setLoading(true);
      
      try {
        const { data, error } = await supabase
          .from('properties')
          .select('*')
          .eq('id', propertyId)
          .maybeSingle();

        if (isMounted) {
          if (!error && data) {
            const imgs =
              data.images && Array.isArray(data.images) && data.images.length > 0
                ? data.images
                : ['https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=700&q=80'];

            setProperty({
              ...data,
              images: imgs,
              mainImage: imgs[0],
            });
          }
        }
      } catch (err) {
        console.error('Fetch error:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchPropertyDetails();

    return () => {
      isMounted = false;
    };
  }, [propertyId]);

  const formatMaskedPhone = (phone: string) => {
    if (!phone || phone.length < 6) return '070 ********';
    return phone.substring(0, 4) + ' **** ' + phone.substring(phone.length - 2);
  };

  if (loading) {
    return (
      <div style={{ background: '#f8fafc', minHeight: '100vh' }}>
        <Header user={user} myAdsCount={myAdsCount} onSignOut={handleSignOut} />
        <div style={{ textAlign: 'center', padding: '120px 20px', color: '#64748b', fontFamily: 'sans-serif' }}>
          <div style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>Loading property details...</div>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div style={{ background: '#f8fafc', minHeight: '100vh' }}>
        <Header user={user} myAdsCount={myAdsCount} onSignOut={handleSignOut} />
        <div style={{ textAlign: 'center', padding: '100px 20px', fontFamily: 'sans-serif' }}>
          <h2 style={{ color: '#0f172a', marginBottom: '12px' }}>Property Not Found</h2>
          <p style={{ color: '#64748b', marginBottom: '20px' }}>
            The property you are looking for does not exist.
          </p>
          <button
            onClick={() => router.push('/')}
            style={{
              background: '#10b981',
              color: '#fff',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            ← Back to Home
          </button>
        </div>
      </div>
    );
  }

  const imagesList = property.images || [];
  const formattedDate = property.created_at
    ? new Date(property.created_at).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Recently Added';

  return (
    <div style={{ background: '#f8fafc', minHeight: '100vh', paddingBottom: '60px' }}>
      {/* Common Reusable Header */}
      <Header user={user} myAdsCount={myAdsCount} onSignOut={handleSignOut} />

      {/* Main Content */}
      <div style={{ maxWidth: '1200px', margin: '24px auto', padding: '0 20px' }}>
        {/* Breadcrumb & Back Link */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div
            style={{
              fontSize: '12.5px',
              color: '#64748b',
              display: 'flex',
              gap: '8px',
              alignItems: 'center',
            }}
          >
            <a href="/" style={{ color: '#64748b', textDecoration: 'none' }}>Home</a> &gt;{' '}
            <span>{property.city || 'Colombo'}</span> &gt;{' '}
            <strong style={{ color: '#0f172a' }}>{property.prop_type || 'Property'}</strong>
          </div>

          <a
            href="/"
            style={{
              textDecoration: 'none',
              fontSize: '13px',
              fontWeight: 600,
              color: '#059669',
            }}
          >
            ← Back to All Properties
          </a>
        </div>

        {/* --- PHOTO GRID (Bayut Style) --- */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '2fr 1fr',
            gap: '14px',
            marginBottom: '24px',
            borderRadius: '16px',
            overflow: 'hidden',
          }}
        >
          {/* Main Large Image */}
          <div style={{ position: 'relative', height: '420px', background: '#000' }}>
            <img
              src={
                imagesList[activeImageIdx] ||
                imagesList[0] ||
                'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=700&q=80'
              }
              alt={property.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />

            {/* Glassmorphism Buttons */}
            <div style={{ position: 'absolute', bottom: '20px', left: '20px', display: 'flex', gap: '10px' }}>
              <button
                onClick={() => alert('Map view coming soon!')}
                style={{
                  background: 'rgba(15, 23, 42, 0.65)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>📍</span> Map
              </button>

              <button
                onClick={() => alert('Video tour not available.')}
                style={{
                  background: 'rgba(15, 23, 42, 0.65)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>🎥 Request video</span>
              </button>
            </div>
          </div>

          {/* Right Thumbnails */}
          <div style={{ display: 'grid', gridTemplateRows: '1fr 1fr', gap: '14px', height: '420px' }}>
            {imagesList.length > 1 ? (
              imagesList.slice(1, 3).map((imgUrl: string, idx: number) => {
                const actualIndex = idx + 1;
                return (
                  <div
                    key={idx}
                    onClick={() => setActiveImageIdx(actualIndex)}
                    style={{
                      position: 'relative',
                      height: '203px',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      border: activeImageIdx === actualIndex ? '2px solid #059669' : '1px solid #e2e8f0',
                    }}
                  >
                    <img src={imgUrl} alt="Thumb" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    {idx === 1 && imagesList.length > 3 && (
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'rgba(0, 0, 0, 0.5)',
                          backdropFilter: 'blur(4px)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#fff',
                          fontSize: '16px',
                          fontWeight: 700,
                        }}
                      >
                        +{imagesList.length - 3} Photos
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div
                style={{
                  background: '#e2e8f0',
                  height: '100%',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b',
                  fontSize: '13px',
                }}
              >
                No extra photos
              </div>
            )}
          </div>
        </div>

        {/* --- MAIN DETAILS & TABLES --- */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '30px', alignItems: 'start' }}>
          {/* Left Column */}
          <div style={{ display: 'grid', gap: '24px' }}>
            <div
              style={{
                background: '#ffffff',
                padding: '28px',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
              }}
            >
              <p style={{ margin: '0 0 4px', fontSize: '28px', fontWeight: 800, color: '#059669' }}>
                Rs. {Number(property.price || 0).toLocaleString()}{' '}
                <span style={{ fontSize: '14px', fontWeight: 500, color: '#64748b' }}>/ month</span>
              </p>

              <h1 style={{ margin: '0 0 6px', fontSize: '22px', color: '#0f172a' }}>{property.title}</h1>
              <p style={{ margin: '0 0 16px', fontSize: '14px', color: '#64748b' }}>
                📍 {property.address}, {property.city}
              </p>

              <div
                style={{
                  display: 'flex',
                  gap: '20px',
                  padding: '14px 0',
                  borderTop: '1px solid #f1f5f9',
                  borderBottom: '1px solid #f1f5f9',
                  marginBottom: '20px',
                  fontSize: '14px',
                  color: '#334155',
                  fontWeight: 600,
                }}
              >
                <span>🛏️ {property.beds} Beds</span>
                <span>🚿 {property.baths} Baths</span>
                <span>📐 {property.area || 'Not specified'}</span>
              </div>

              {/* Catchy Subtitle */}
              <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', marginBottom: '12px' }}>
                ✨ {property.beds} Bedrooms | {property.furnishing} | {property.prop_type} in {property.city}
              </div>

              <h3 style={{ margin: '16px 0 10px', fontSize: '16px', color: '#0f172a' }}>About This Property</h3>
              <p
                style={{
                  fontSize: '14.5px',
                  lineHeight: '1.8',
                  color: '#475569',
                  whiteSpace: 'pre-line',
                  margin: '0 0 20px 0',
                }}
              >
                {property.description}
              </p>

              {/* Property Highlights */}
              <div
                style={{
                  background: '#f8fafc',
                  padding: '16px',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                }}
              >
                <p style={{ margin: '0 0 8px', fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                  The Property Highlights are:
                </p>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: '18px',
                    fontSize: '13.5px',
                    color: '#475569',
                    display: 'grid',
                    gap: '6px',
                  }}
                >
                  <li>{property.beds} Bedrooms available</li>
                  <li>{property.baths} Bathrooms</li>
                  <li>Property Type: {property.prop_type}</li>
                  <li>Furnishing Status: {property.furnishing}</li>
                </ul>
              </div>
            </div>

            {/* --- PROPERTY INFORMATION TABLE --- */}
            <div
              style={{
                background: '#ffffff',
                padding: '28px',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
              }}
            >
              <h3 style={{ margin: '0 0 16px', fontSize: '18px', color: '#0f172a' }}>Property Information</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '14px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingBottom: '12px',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span style={{ color: '#64748b' }}>Type</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{property.prop_type}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingBottom: '12px',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span style={{ color: '#64748b' }}>Furnishing</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{property.furnishing}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingBottom: '12px',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span style={{ color: '#64748b' }}>Purpose</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>For Rent</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingBottom: '12px',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span style={{ color: '#64748b' }}>Added on</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{formattedDate}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingBottom: '12px',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span style={{ color: '#64748b' }}>Reference no.</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>
                    homerent.lk - #{String(property.id || '').substring(0, 6)}
                  </span>
                </div>
              </div>
            </div>

            {/* --- VALIDATED INFORMATION TABLE --- */}
            <div
              style={{
                background: '#ffffff',
                padding: '28px',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>Validated Information</h3>
                <span
                  style={{
                    background: '#d1fae5',
                    color: '#065f46',
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '999px',
                  }}
                >
                  ✓ Checked
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '14px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingBottom: '12px',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span style={{ color: '#64748b' }}>Ownership</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>Freehold</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingBottom: '12px',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span style={{ color: '#64748b' }}>Usage</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>Residential</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingBottom: '12px',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span style={{ color: '#64748b' }}>Built-up Area</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{property.area || 'Not specified'}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingBottom: '12px',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <span style={{ color: '#64748b' }}>City Area</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{property.city}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Owner Contact Card */}
          <div style={{ display: 'grid', gap: '20px', position: 'sticky', top: '20px' }}>
            <div
              style={{
                background: '#ffffff',
                padding: '24px',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
              }}
            >
              <p style={{ margin: '0 0 4px', fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Listed by Owner</p>
              <p style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>
                👤 {property.contact_name || 'Property Owner'}
              </p>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '16px',
                  background: '#f8fafc',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                }}
              >
                <span style={{ fontSize: '14.5px', fontWeight: 700, color: '#1e293b', letterSpacing: '0.5px' }}>
                  📞 {showFullNumber ? property.contact_phone : formatMaskedPhone(property.contact_phone)}
                </span>
                {!showFullNumber && (
                  <button
                    onClick={() => setShowFullNumber(true)}
                    style={{
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      border: '1px solid #bfdbfe',
                      padding: '5px 12px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Show Number
                  </button>
                )}
              </div>

              <a
                href={`https://wa.me/94${String(property.contact_phone || '').replace(/^0/, '')}?text=${encodeURIComponent(
                  `ආයුබෝවන්! මම homerent.lk වෙබ් අඩවියෙන් "${property.title}" දැන්වීම දැක්කා. මේ ගැන වැඩි විස්තර දැනගන්න පුළුවන්ද?`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  background: '#22c55e',
                  color: '#ffffff',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  boxShadow: '0 2px 8px rgba(34, 197, 94, 0.3)',
                }}
              >
                <span>💬 Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}