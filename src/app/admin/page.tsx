'use client';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { postToFacebookPage } from '@/utils/facebookPost';

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL;

export default function AdminDashboard() {
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Admin Login Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Ads States (Pending & Approved)
  const [activeTab, setActiveTab] = useState<'pending' | 'approved'>('pending');
  const [ads, setAds] = useState<any[]>([]);
  const [loadingAds, setLoadingAds] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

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

  const fetchAds = async (statusFilter: 'pending' | 'approved') => {
    setLoadingAds(true);
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('status', statusFilter)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setAds(data);
    }
    setLoadingAds(false);
  };

  useEffect(() => {
    if (user && user.email === ADMIN_EMAIL) {
      fetchAds(activeTab);
    }
  }, [user, activeTab]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setLoginError(error.message);
    }
    setLoggingIn(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const handleApprove = async (ad: any) => {
    setProcessingId(ad.id);
    try {
      const { error } = await supabase
        .from('properties')
        .update({ status: 'approved' })
        .eq('id', ad.id);

      if (error) throw error;

      await postToFacebookPage(ad);

      alert('✅ Ad Approved & Posted to Facebook!');
      fetchAds(activeTab);
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this advertisement?')) return;
    setProcessingId(id);
    try {
      const { error } = await supabase.from('properties').delete().eq('id', id);
      if (error) throw error;
      alert('🗑️ Advertisement deleted successfully!');
      fetchAds(activeTab);
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  if (authLoading) {
    return <div style={{ textAlign: 'center', padding: '80px' }}>Checking admin access...</div>;
  }

  // 1. Admin Login Screen
  if (!user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: '20px' }}>
        <div style={{ width: '100%', maxWidth: '400px', background: '#fff', padding: '32px', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔐</div>
            <h2 style={{ margin: 0, color: '#0f172a' }}>homerent.lk Admin Login</h2>
            <p style={{ margin: '6px 0 0', fontSize: '13.5px', color: '#64748b' }}>
              Sign in with your authorized admin account
            </p>
          </div>

          {loginError && (
            <div style={{ background: '#fef2f2', color: '#b91c1c', padding: '10px', borderRadius: '8px', fontSize: '13px', marginBottom: '16px', border: '1px solid #fecaca' }}>
              ⚠️ {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin}>
            <div className="form-group">
              <label className="form-label">Admin Email</label>
              <input
                type="email"
                className="form-input"
                placeholder="admin@homerent.lk.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn-submit-ad" style={{ width: '100%', marginTop: '8px' }} disabled={loggingIn}>
              {loggingIn ? 'Signing In...' : 'Sign In to Admin'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <a href="/" style={{ fontSize: '13px', color: '#64748b', textDecoration: 'none' }}>← Back to homerent.lk</a>
          </div>
        </div>
      </div>
    );
  }

  // 2. Access Denied for non-admin users
  if (user.email !== ADMIN_EMAIL) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <div style={{ textAlign: 'center', maxWidth: '420px', background: '#fef2f2', padding: '32px', borderRadius: '14px', border: '1px solid #fecaca' }}>
          <div style={{ fontSize: '40px', marginBottom: '10px' }}>⛔</div>
          <h2 style={{ color: '#991b1b', margin: '0 0 8px' }}>Access Denied</h2>
          <p style={{ color: '#b91c1c', fontSize: '14px', marginBottom: '20px' }}>
            The account <strong>{user.email}</strong> does not have administrator privileges.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <button onClick={handleLogout} className="btn-cancel" style={{ cursor: 'pointer' }}>Sign Out</button>
            <a href="/" className="btn-submit-ad" style={{ textDecoration: 'none' }}>Go Home</a>
          </div>
        </div>
      </div>
    );
  }

  // 3. Admin Dashboard with Tabs (Pending & Live Ads)
  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '30px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', color: '#0f172a' }}>🛡️ homerent.lk Admin Panel</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '14px' }}>
            Manage pending approvals and live advertisements
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <a href="/" className="btn-cancel" style={{ textDecoration: 'none' }}>← Back to Site</a>
          <button
            onClick={handleLogout}
            style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', padding: '8px 16px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
        <button
          onClick={() => setActiveTab('pending')}
          style={{
            padding: '10px 18px',
            borderRadius: '8px',
            border: 'none',
            fontWeight: 600,
            cursor: 'pointer',
            background: activeTab === 'pending' ? '#0f172a' : '#f1f5f9',
            color: activeTab === 'pending' ? '#ffffff' : '#475569',
          }}
        >
          ⏳ Pending Approval
        </button>
        <button
          onClick={() => setActiveTab('approved')}
          style={{
            padding: '10px 18px',
            borderRadius: '8px',
            border: 'none',
            fontWeight: 600,
            cursor: 'pointer',
            background: activeTab === 'approved' ? '#059669' : '#f1f5f9',
            color: activeTab === 'approved' ? '#ffffff' : '#475569',
          }}
        >
          ✅ Live Ads on Website
        </button>
      </div>

      {loadingAds ? (
        <p>Loading advertisements...</p>
      ) : ads.length === 0 ? (
        <div style={{ background: '#f8fafc', padding: '40px', borderRadius: '12px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>✨</div>
          <h3 style={{ margin: 0, color: '#334155' }}>
            {activeTab === 'pending' ? 'No Pending Ads' : 'No Live Ads Found'}
          </h3>
          <p style={{ color: '#64748b', fontSize: '14px' }}>
            {activeTab === 'pending'
              ? 'All submitted advertisements have been reviewed.'
              : 'There are currently no approved advertisements live on the site.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {ads.map((ad) => (
            <div key={ad.id} style={{
              display: 'flex',
              gap: '20px',
              background: '#fff',
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              alignItems: 'center',
              flexWrap: 'wrap'
            }}>
              <img
                src={ad.images?.[0]}
                alt={ad.title}
                style={{ width: '160px', height: '120px', objectFit: 'cover', borderRadius: '8px' }}
              />
              <div style={{ flex: 1, minWidth: '250px' }}>
                {ad.status === 'pending' ? (
                  <span style={{ background: '#fef3c7', color: '#92400e', fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px' }}>
                    PENDING REVIEW
                  </span>
                ) : (
                  <span style={{ background: '#d1fae5', color: '#065f46', fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px' }}>
                    LIVE ON SITE
                  </span>
                )}
                <h3 style={{ margin: '8px 0 4px', fontSize: '18px', color: '#0f172a' }}>{ad.title}</h3>
                <p style={{ margin: '0 0 6px', fontSize: '14px', color: '#475569' }}>
                  📍 {ad.address}, {ad.city} • 🏡 {ad.prop_type} ({ad.furnishing})
                </p>
                <p style={{ margin: '0 0 6px', fontSize: '15px', fontWeight: 700, color: '#059669' }}>
                  Rs. {Number(ad.price).toLocaleString()} / month
                </p>
                <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                  👤 {ad.contact_name} | 📞 {ad.contact_phone}
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {ad.status === 'pending' && (
                  <button
                    onClick={() => handleApprove(ad)}
                    disabled={processingId === ad.id}
                    style={{
                      background: '#059669',
                      color: '#fff',
                      border: 'none',
                      padding: '10px 16px',
                      borderRadius: '8px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {processingId === ad.id ? 'Processing...' : '✅ Approve & Post to FB'}
                  </button>
                )}
                <button
                  onClick={() => handleDelete(ad.id)}
                  disabled={processingId === ad.id}
                  style={{
                    background: '#fee2e2',
                    color: '#b91c1c',
                    border: 'none',
                    padding: '10px 16px',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {processingId === ad.id ? 'Deleting...' : '🗑️ Delete Ad'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}