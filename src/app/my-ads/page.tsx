'use client';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function MyAdsDashboard() {
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [myAds, setMyAds] = useState<any[]>([]);
  const [loadingAds, setLoadingAds] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setAuthLoading(false);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  const fetchMyAds = async (email: string) => {
    setLoadingAds(true);
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('user_email', email)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setMyAds(data);
    }
    setLoadingAds(false);
  };

  useEffect(() => {
    if (user?.email) {
      fetchMyAds(user.email);
    }
  }, [user]);

  const handleDeleteMyAd = async (id: string) => {
    if (!confirm('Are you sure you want to delete this advertisement?')) return;
    setDeletingId(id);
    try {
      const { error } = await supabase.from('properties').delete().eq('id', id);
      if (error) throw error;
      if (user?.email) fetchMyAds(user.email);
    } catch (err: any) {
      alert('Error deleting ad: ' + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      {/* Header */}
      <header className="site-header">
        <div className="header-container">
          <a href="/" className="logo-area" style={{ textDecoration: 'none' }}>
            <div className="logo-box">L</div>
            <div className="logo-text">
              Lanka<span>Rent</span>
            </div>
          </a>

          <div className="header-actions">
            <a href="/" className="btn-cancel" style={{ textDecoration: 'none' }}>← Home</a>
            <a href="/post-ad" className="btn-post" style={{ textDecoration: 'none' }}>+ Post New Ad</a>
          </div>
        </div>
      </header>

      <div style={{ maxWidth: '960px', margin: '0 auto', padding: '32px 20px' }}>
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ margin: 0, fontSize: '24px', color: '#0f172a' }}>📋 My Advertisements</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '14px' }}>
            Track the approval status and manage your posted properties
          </p>
        </div>

        {authLoading ? (
          <p>Checking account...</p>
        ) : !user ? (
          <div style={{ background: '#fff', padding: '40px', borderRadius: '14px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '36px', marginBottom: '10px' }}>🔒</div>
            <h3 style={{ margin: '0 0 8px', color: '#0f172a' }}>Please Sign In</h3>
            <p style={{ color: '#64748b', fontSize: '14px', marginBottom: '20px' }}>
              Sign in to view and manage the advertisements you have posted on homerent.lk.
            </p>
            <a href="/signin" className="btn-submit-ad" style={{ textDecoration: 'none', display: 'inline-block' }}>
              Sign In Now
            </a>
          </div>
        ) : loadingAds ? (
          <p>Loading your advertisements...</p>
        ) : myAds.length === 0 ? (
          <div style={{ background: '#fff', padding: '48px 20px', borderRadius: '14px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '38px', marginBottom: '10px' }}>🏡</div>
            <h3 style={{ margin: '0 0 8px', color: '#0f172a' }}>No Advertisements Yet</h3>
            <p style={{ color: '#64748b', fontSize: '14px', marginBottom: '20px' }}>
              You haven&apos;t posted any properties under <strong>{user.email}</strong> yet.
            </p>
            <a href="/post-ad" className="btn-post" style={{ textDecoration: 'none' }}>
              + Post Your First Ad Free
            </a>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '16px' }}>
            {myAds.map((ad) => (
              <div
                key={ad.id}
                style={{
                  display: 'flex',
                  gap: '20px',
                  background: '#fff',
                  padding: '20px',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                }}
              >
                <img
                  src={ad.images?.[0]}
                  alt={ad.title}
                  style={{ width: '150px', height: '110px', objectFit: 'cover', borderRadius: '8px' }}
                />

                <div style={{ flex: 1, minWidth: '240px' }}>
                  {/* Status Badge */}
                  {ad.status === 'approved' ? (
                    <span style={{
                      background: '#d1fae5',
                      color: '#065f46',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: '6px',
                      display: 'inline-block',
                    }}>
                      ✅ LIVE ON SITE & FACEBOOK
                    </span>
                  ) : (
                    <span style={{
                      background: '#fef3c7',
                      color: '#92400e',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: '6px',
                      display: 'inline-block',
                    }}>
                      ⏳ PENDING ADMIN APPROVAL
                    </span>
                  )}

                  <h3 style={{ margin: '8px 0 4px', fontSize: '17px', color: '#0f172a' }}>{ad.title}</h3>
                  <p style={{ margin: '0 0 6px', fontSize: '13.5px', color: '#475569' }}>
                    📍 {ad.address}, {ad.city} • {ad.prop_type}
                  </p>
                  <p style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#059669' }}>
                    Rs. {Number(ad.price).toLocaleString()} / month
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {ad.status === 'approved' && (
                    <a
                      href={`/property/${ad.id}`}
                      style={{
                        background: '#eff6ff',
                        color: '#1d4ed8',
                        padding: '8px 14px',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 600,
                        textDecoration: 'none',
                        textAlign: 'center',
                      }}
                    >
                      👁️ View Live Ad
                    </a>
                  )}
                  <button
                    onClick={() => handleDeleteMyAd(ad.id)}
                    disabled={deletingId === ad.id}
                    style={{
                      background: '#fee2e2',
                      color: '#b91c1c',
                      border: 'none',
                      padding: '8px 14px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {deletingId === ad.id ? 'Removing...' : '🗑️ Delete'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}