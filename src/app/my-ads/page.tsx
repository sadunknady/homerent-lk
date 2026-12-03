'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function MyAdsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [ads, setAds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      if (data.user?.email) {
        fetchUserAds(data.user.email);
      } else {
        setLoading(false);
      }
    });
  }, []);

  const fetchUserAds = async (email: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .eq('user_email', email)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching user ads:', error);
      } else {
        setAds(data || []);
      }
    } catch (err) {
      console.error('Unexpected error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('ඔබට මෙම දැන්වීම ඉවත් කිරීමට අවශ්‍ය බව විශ්වාසද?')) return;

    try {
      const { error } = await supabase.from('properties').delete().eq('id', id);
      if (error) throw error;
      setAds(ads.filter((item) => item.id !== id));
      alert('දැන්වීම සාර්ථකව ඉවත් කරන ලදී.');
    } catch (err: any) {
      alert('දෝෂයක් ඇති විය: ' + err.message);
    }
  };

  return (
    <div style={{ background: '#f8fafc', minHeight: '100vh', fontFamily: 'system-ui, -apple-system, sans-serif', paddingBottom: '60px' }}>
      
      {/* HEADER SECTION (Matched with Home Page) */}
      <header className="site-header" style={{ background: '#0f172a', borderBottom: 'none', position: 'relative', padding: '16px 24px' }}>
        <div className="header-container" style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          
          {/* Logo & Brand */}
          {/* Logo & Brand */}
          <a href="/" className="logo-area" style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none' }}>
            <img 
              src="/logo.png" 
              alt="HomeRent.lk" 
              style={{ height: '70px', width: 'auto', objectFit: 'contain' }} 
            />
          </a>

          {/* Centered Brand Title & Slogan */}
          <div style={{ textAlign: 'center', position: 'absolute', left: '50%', transform: 'translateX(-50%)' }}>
            <h1 style={{ margin: 0, fontSize: '21px', fontWeight: 600, color: '#ffffff', letterSpacing: '-0.5px' }}>
              HomeRent.lk
            </h1>
            <p style={{ margin: '2px 0 0 0', fontSize: '13px', fontWeight: 500, color: '#10b981' }}>
              Find Your Perfect Home in Sri Lanka
            </p>
          </div>

          {/* Right Action Buttons */}
          <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px', zIndex: 10 }}>
            {user && (
              <a
                href="/my-ads"
                style={{ textDecoration: 'none', background: '#1e293b', color: '#60a5fa', border: '1px solid #334155', padding: '8px 14px', borderRadius: '8px', fontSize: '13.5px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                📋 My Ads
              </a>
            )}
            <a href="/" style={{ textDecoration: 'none', background: '#ffffff', color: '#0f172a', padding: '8px 14px', borderRadius: '8px', fontSize: '13.5px', fontWeight: 600 }}>
              ← මුල් පිටුවට (Home)
            </a>
          </div>
        </div>

        {/* Gradient Color Line at the Bottom of Header */}
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '3.5px',
          background: 'linear-gradient(90deg, #10b981 0%, #3b82f6 50%, #8b5cf6 100%)'
        }}></div>
      </header>

      {/* MAIN CONTENT */}
      <main style={{ maxWidth: '1000px', margin: '30px auto', padding: '0 20px' }}>
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ margin: '0 0 4px', fontSize: '22px', color: '#0f172a', fontWeight: 700 }}>
            📋 My Advertisements
          </h2>
          <p style={{ margin: 0, fontSize: '13.5px', color: '#64748b' }}>
            Track the approval status and manage your posted properties
          </p>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#64748b', fontSize: '15px' }}>
            ⏳ දත්ත ලබාගනිමින් පවතී...
          </div>
        ) : !user ? (
          <div style={{ background: '#fff', padding: '40px', borderRadius: '12px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
            <p style={{ fontSize: '15px', color: '#475569', marginBottom: '16px' }}>ඔබගේ දැන්වීම් බැලීමට කරුණාකර Sign in වන්න.</p>
            <a
              href="/login"
              style={{ display: 'inline-block', background: '#0f172a', color: '#fff', padding: '10px 20px', borderRadius: '8px', textDecoration: 'none', fontWeight: 600, fontSize: '14px' }}
            >
              Sign In
            </a>
          </div>
        ) : ads.length === 0 ? (
          <div style={{ background: '#fff', padding: '50px 20px', borderRadius: '16px', textAlign: 'center', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
            <span style={{ fontSize: '36px' }}>🏡</span>
            <h3 style={{ margin: '12px 0 6px', fontSize: '18px', color: '#0f172a' }}>No Advertisements Yet</h3>
            <p style={{ margin: '0 0 20px', fontSize: '13.5px', color: '#64748b' }}>
              You haven't posted any properties under <strong>{user.email}</strong> yet.
            </p>
            <a
              href="/post-ad"
              style={{ display: 'inline-block', background: '#059669', color: '#fff', padding: '10px 22px', borderRadius: '8px', textDecoration: 'none', fontWeight: 700, fontSize: '14px' }}
            >
              + Post Your First Ad Free
            </a>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '16px' }}>
            {ads.map((ad) => (
              <div
                key={ad.id}
                style={{
                  background: '#fff',
                  borderRadius: '12px',
                  padding: '18px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '20px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <img
                    src={ad.images?.[0] || 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=300&q=80'}
                    alt={ad.title}
                    style={{ width: '90px', height: '70px', objectFit: 'cover', borderRadius: '8px' }}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: ad.status === 'approved' ? '#d1fae5' : '#fef3c7',
                          color: ad.status === 'approved' ? '#065f46' : '#92400e',
                        }}
                      >
                        {ad.status === 'approved' ? 'Active / Approved' : 'Pending Review (සමාලෝචනය වෙමින්)'}
                      </span>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>{ad.prop_type}</span>
                    </div>

                    <h4 style={{ margin: '0 0 4px', fontSize: '15px', color: '#0f172a', fontWeight: 700 }}>
                      {ad.title}
                    </h4>
                    <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                      📍 {ad.city} | Rs. {Number(ad.price).toLocaleString()} /month
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {ad.status === 'approved' && (
                    <a
                      href="/"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ background: '#f1f5f9', color: '#1e293b', padding: '8px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, textDecoration: 'none' }}
                    >
                      View Live ↗
                    </a>
                  )}
                  <button
                    onClick={() => handleDelete(ad.id)}
                    style={{ background: '#fee2e2', color: '#991b1b', border: 'none', padding: '8px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}