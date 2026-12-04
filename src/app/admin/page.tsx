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

  // Dashboard Tabs ('pending' | 'approved' | 'agents')
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'agents'>('pending');
  
  // Ads & Agents States
  const [ads, setAds] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(false);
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

  const fetchData = async (tab: 'pending' | 'approved' | 'agents') => {
    setLoadingData(true);
    if (tab === 'agents') {
      const { data, error } = await supabase
        .from('agents')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setAgents(data);
      }
    } else {
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .eq('status', tab)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setAds(data);
      }
    }
    setLoadingData(false);
  };

  useEffect(() => {
    if (user && user.email === ADMIN_EMAIL) {
      fetchData(activeTab);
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

  const handleApproveAd = async (ad: any) => {
    setProcessingId(ad.id);
    try {
      const { error } = await supabase
        .from('properties')
        .update({ status: 'approved' })
        .eq('id', ad.id);

      if (error) throw error;

      await postToFacebookPage(ad);

      alert('✅ Ad Approved & Posted to Facebook!');
      fetchData(activeTab);
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeleteAd = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this advertisement?')) return;
    setProcessingId(id);
    try {
      const { error } = await supabase.from('properties').delete().eq('id', id);
      if (error) throw error;
      alert('🗑️ Advertisement deleted successfully!');
      fetchData(activeTab);
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  // Partner Agent Approval / Management Handlers
  const handleApproveAgent = async (agentId: string, fullName: string) => {
    setProcessingId(agentId);
    try {
      // Generate a unique agent code like HR-AGT-1042
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      const agentCode = `HR-AGT-${randomNum}`;

      const { error } = await supabase
        .from('agents')
        .update({ status: 'approved', agent_code: agentCode })
        .eq('id', agentId);

      if (error) throw error;

      alert(`✅ Agent "${fullName}" approved successfully! Generated Code: ${agentCode}`);
      fetchData('agents');
    } catch (err: any) {
      alert('Error approving agent: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeleteAgent = async (agentId: string) => {
    if (!confirm('Are you sure you want to remove this agent registration?')) return;
    setProcessingId(agentId);
    try {
      const { error } = await supabase.from('agents').delete().eq('id', agentId);
      if (error) throw error;
      alert('🗑️ Agent record deleted successfully!');
      fetchData('agents');
    } catch (err: any) {
      alert('Error deleting agent: ' + err.message);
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
            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 600, color: '#334155' }}>Admin Email</label>
              <input
                type="email"
                className="form-input"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                placeholder="admin@homerent.lk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 600, color: '#334155' }}>Password</label>
              <input
                type="password"
                className="form-input"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn-submit-ad" style={{ width: '100%', padding: '12px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }} disabled={loggingIn}>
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
            <button onClick={handleLogout} style={{ padding: '8px 16px', borderRadius: '8px', background: '#fff', border: '1px solid #cbd5e1', cursor: 'pointer' }}>Sign Out</button>
            <a href="/" style={{ padding: '8px 16px', borderRadius: '8px', background: '#0f172a', color: '#fff', textDecoration: 'none' }}>Go Home</a>
          </div>
        </div>
      </div>
    );
  }

  // 3. Admin Dashboard with Tabs (Pending Ads, Live Ads, Partner Agents)
  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '30px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', color: '#0f172a' }}>🛡️ homerent.lk Admin Panel</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '14px' }}>
            Manage pending approvals, live advertisements, and partner agents
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <a href="/" style={{ padding: '8px 16px', borderRadius: '8px', background: '#f1f5f9', color: '#475569', textDecoration: 'none', display: 'flex', alignItems: 'center', fontWeight: 600, fontSize: '13.5px' }}>← Back to Site</a>
          <button
            onClick={handleLogout}
            style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', padding: '8px 16px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', flexWrap: 'wrap' }}>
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
          ⏳ Pending Ads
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
        <button
          onClick={() => setActiveTab('agents')}
          style={{
            padding: '10px 18px',
            borderRadius: '8px',
            border: 'none',
            fontWeight: 600,
            cursor: 'pointer',
            background: activeTab === 'agents' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'agents' ? '#ffffff' : '#475569',
          }}
        >
          👥 Partner Agents
        </button>
      </div>

      {loadingData ? (
        <p style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading records...</p>
      ) : activeTab === 'agents' ? (
        /* AGENTS MANAGEMENT TAB */
        agents.length === 0 ? (
          <div style={{ background: '#f8fafc', padding: '40px', borderRadius: '12px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>👤</div>
            <h3 style={{ margin: 0, color: '#334155' }}>No Partner Agents Found</h3>
            <p style={{ color: '#64748b', fontSize: '14px' }}>No agents have registered yet.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '16px' }}>
            {agents.map((ag) => (
              <div key={ag.id} style={{
                display: 'flex',
                justifyContent: 'space-between',
                background: '#fff',
                padding: '20px',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px'
              }}>
                <div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                    {ag.status === 'approved' ? (
                      <span style={{ background: '#d1fae5', color: '#065f46', fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px' }}>
                        APPROVED ({ag.agent_code || 'No Code'})
                      </span>
                    ) : (
                      <span style={{ background: '#fef3c7', color: '#92400e', fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px' }}>
                        PENDING APPROVAL
                      </span>
                    )}
                    <span style={{ fontSize: '12px', color: '#64748b' }}>District: <strong>{ag.district}</strong></span>
                  </div>
                  <h3 style={{ margin: '0 0 4px', fontSize: '18px', color: '#0f172a' }}>{ag.full_name}</h3>
                  <p style={{ margin: '0 0 4px', fontSize: '14px', color: '#475569' }}>
                    🏢 Agency: <strong>{ag.agency_name || 'Independent'}</strong>
                  </p>
                  <p style={{ margin: 0, fontSize: '13.5px', color: '#64748b' }}>
                    📧 {ag.email} • 📞 {ag.phone} {ag.whatsapp ? `• 📱 WhatsApp: ${ag.whatsapp}` : ''}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  {ag.status !== 'approved' && (
                    <button
                      onClick={() => handleApproveAgent(ag.id, ag.full_name)}
                      disabled={processingId === ag.id}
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
                      {processingId === ag.id ? 'Approving...' : '✅ Approve Agent'}
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteAgent(ag.id)}
                    disabled={processingId === ag.id}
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
                    {processingId === ag.id ? 'Deleting...' : '🗑️ Remove'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* PROPERTIES / ADS MANAGEMENT TABS */
        ads.length === 0 ? (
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
                      onClick={() => handleApproveAd(ad)}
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
                    onClick={() => handleDeleteAd(ad.id)}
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
        )
      )}
    </div>
  );
}