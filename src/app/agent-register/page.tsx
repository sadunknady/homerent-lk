'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';

export default function AgentRegisterPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [existingAgent, setExistingAgent] = useState<any>(null);

  // Auth Tabs & States (Login vs Signup)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [phoneInput, setPhoneInput] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  // Agent Registration Form States
  const [fullName, setFullName] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [district, setDistrict] = useState('Kandy');

  const fetchAgentDetails = async (currentUser: any) => {
    if (!currentUser?.email) {
      setExistingAgent(null);
      setLoading(false);
      return;
    }

    const { data: agentData } = await supabase
      .from('agents')
      .select('*')
      .eq('email', currentUser.email)
      .single();

    if (agentData) {
      setExistingAgent(agentData);
    } else {
      const defaultName = currentUser.user_metadata?.full_name || currentUser.email.split('@')[0];
      setFullName(defaultName);
      if (currentUser.email.endsWith('@phone.homerent.lk')) {
        setPhone(currentUser.email.split('@')[0]);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    const checkUserAndAgent = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const currentUser = session?.user || null;
      setUser(currentUser);
      await fetchAgentDetails(currentUser);
    };

    checkUserAndAgent();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const currentUser = session?.user || null;
      setUser(currentUser);
      if (currentUser) {
        await fetchAgentDetails(currentUser);
      } else {
        setExistingAgent(null);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Google Login Handler
  const handleGoogleLogin = async () => {
    setAuthError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/agent-register`,
      },
    });
    if (error) setAuthError(error.message);
  };

  // Phone Number & Password Login / Signup Handler
  const handlePhoneAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    setAuthMessage(null);

    const cleanPhone = phoneInput.trim();
    if (!cleanPhone || cleanPhone.length < 9) {
      setAuthError('කරුණාකර නිවැරදි දුරකථන අංකයක් ඇතුළත් කරන්න.');
      setAuthLoading(false);
      return;
    }

    const pseudoEmail = `${cleanPhone}@phone.homerent.lk`;

    try {
      if (authMode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: pseudoEmail,
          password: authPassword,
        });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: pseudoEmail,
          password: authPassword,
          options: {
            data: { phone: cleanPhone },
          },
        });
        if (error) throw error;
        if (data?.user && !data.session) {
          setAuthMessage('🎉 ගිණුම සාර්ථකයි! දැන් ඔබට පිවිසිය හැක.');
        }
      }
    } catch (err: any) {
      setAuthError(err.message || 'පිවිසීමේදී දෝෂයක් ඇති විය.');
    } finally {
      setAuthLoading(false);
    }
  };

  const generateAgentCode = () => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `HR-AGT-${randomNum}`;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email) {
      alert('කරුණාකර මුලින්ම Login වන්න.');
      return;
    }

    setSubmitting(true);
    try {
      const newAgentCode = generateAgentCode();
      const userPhone = phone || (user.email.endsWith('@phone.homerent.lk') ? user.email.split('@')[0] : '');

      const { data, error } = await supabase
        .from('agents')
        .insert([
          {
            agent_code: newAgentCode,
            full_name: fullName,
            agency_name: agencyName || 'Independent Property Agent',
            email: user.email,
            phone: userPhone,
            whatsapp: whatsapp || userPhone,
            district,
            status: 'pending',
          },
        ])
        .select()
        .single();

      if (error) throw error;
      setExistingAgent(data);
    } catch (err: any) {
      alert('ලියාපදිංචි වීමේදී දෝෂයක් ඇති විය: ' + (err.message || JSON.stringify(err)));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ background: '#f8fafc', minHeight: '100vh', fontFamily: 'system-ui, -apple-system, sans-serif', paddingBottom: '60px' }}>
      <Header user={user} />

      <main style={{ maxWidth: '580px', margin: '36px auto', padding: '0 20px' }}>
        <div style={{ background: '#ffffff', borderRadius: '20px', padding: '32px', border: '1px solid #e2e8f0', boxShadow: '0 10px 30px rgba(0,0,0,0.04)' }}>
          
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>⏳ පරීක්ෂා කරමින් පවතී...</div>
          ) : !user ? (
            /* 1. AGENT LOGIN & SIGNUP PORTAL (Phone + Password & Google) */
            <div>
              <div style={{ textAlign: 'center', marginBottom: '22px' }}>
                <div style={{ width: '56px', height: '56px', background: '#ecfdf5', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', margin: '0 auto 12px' }}>
                  📞
                </div>
                <h1 style={{ margin: '0 0 6px', fontSize: '22px', color: '#0f172a', fontWeight: 800 }}>
                  HomeRent.lk Partner Agent Portal
                </h1>
                <p style={{ margin: 0, color: '#64748b', fontSize: '13.5px', lineHeight: 1.5 }}>
                  ඔබගේ ජංගම දුරකථන අංකය සහ මුරපදය මඟින් පහසුවෙන් ලියාපදිංචි වන්න හෝ පිවිසෙන්න.
                </p>
              </div>

              {/* Login / Register Toggle Tabs */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', background: '#f1f5f9', padding: '4px', borderRadius: '10px', marginBottom: '20px' }}>
                <button
                  type="button"
                  onClick={() => { setAuthMode('login'); setAuthError(null); setAuthMessage(null); }}
                  style={{
                    padding: '9px',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: authMode === 'login' ? '#ffffff' : 'transparent',
                    color: authMode === 'login' ? '#0f172a' : '#64748b',
                    boxShadow: authMode === 'login' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                  }}
                >
                  🔑 Agent Login (පිවිසෙන්න)
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('signup'); setAuthError(null); setAuthMessage(null); }}
                  style={{
                    padding: '9px',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: authMode === 'signup' ? '#ffffff' : 'transparent',
                    color: authMode === 'signup' ? '#059669' : '#64748b',
                    boxShadow: authMode === 'signup' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                  }}
                >
                  📝 Register (ලියාපදිංචිය)
                </button>
              </div>

              {authError && (
                <div style={{ background: '#fef2f2', color: '#b91c1c', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '14px', border: '1px solid #fecaca' }}>
                  ⚠️ {authError}
                </div>
              )}

              {authMessage && (
                <div style={{ background: '#ecfdf5', color: '#065f46', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '14px', border: '1px solid #a7f3d0' }}>
                  {authMessage}
                </div>
              )}

              {/* Phone Number & Password Form */}
              <form onSubmit={handlePhoneAuth} style={{ display: 'grid', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '5px' }}>
                    ජංගම දුරකථන අංකය (Phone Number)
                  </label>
                  <input
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="0771234567"
                    style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '5px' }}>
                    මුරපදය (Password)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="අවම අක්ෂර 6ක්"
                    style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  style={{
                    background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '13px',
                    borderRadius: '10px',
                    fontSize: '15px',
                    fontWeight: 700,
                    cursor: authLoading ? 'not-allowed' : 'pointer',
                    marginTop: '4px',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                  }}
                >
                  {authLoading
                    ? '⏳ ක්‍රියාත්මක වෙමින් පවතී...'
                    : authMode === 'login'
                    ? '🚀 ගිණුමට පිවිසෙන්න (Sign In)'
                    : '📝 නව ගිණුමක් සාදන්න'}
                </button>
              </form>

              {/* Divider */}
              <div style={{ display: 'flex', alignItems: 'center', margin: '20px 0', color: '#94a3b8', fontSize: '12px' }}>
                <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
                <span style={{ padding: '0 12px' }}>অথবা Google හරහා</span>
                <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
              </div>

              {/* Google Sign-in Button */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  background: '#ffffff',
                  color: '#1e293b',
                  border: '1px solid #cbd5e1',
                  padding: '11px',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                </svg>
                <span>Google ගිණුමෙන් පිවිසෙන්න</span>
              </button>
            </div>
          ) : existingAgent ? (
            existingAgent.status === 'approved' ? (
              /* 2. APPROVED AGENT OFFICIAL ID CARD */
              <div style={{ textAlign: 'center' }}>
                <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: '#ffffff', padding: '30px', borderRadius: '16px', marginBottom: '24px', border: '2px solid #10b981', boxShadow: '0 10px 25px rgba(15, 23, 42, 0.2)' }}>
                  <span style={{ background: '#10b981', color: '#064e3b', fontSize: '11.5px', fontWeight: 800, padding: '4px 12px', borderRadius: '999px', textTransform: 'uppercase' }}>
                    ✅ Official Verified Partner Agent
                  </span>
                  <h2 style={{ margin: '14px 0 4px', fontSize: '24px', fontWeight: 800 }}>{existingAgent.full_name}</h2>
                  <p style={{ margin: '0 0 18px', color: '#94a3b8', fontSize: '14px' }}>{existingAgent.agency_name} • {existingAgent.district}</p>
                  
                  <div style={{ background: 'rgba(255,255,255,0.08)', padding: '14px 24px', borderRadius: '12px', display: 'inline-block', border: '1px solid rgba(255,255,255,0.12)' }}>
                    <span style={{ display: 'block', fontSize: '11px', color: '#cbd5e1', marginBottom: '3px', letterSpacing: '1px' }}>AGENT REGISTRATION ID</span>
                    <span style={{ fontSize: '23px', fontWeight: 800, color: '#34d399', letterSpacing: '1.5px' }}>
                      {existingAgent.agent_code}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <a href="/post-ad" style={{ background: '#059669', color: '#ffffff', padding: '12px 24px', borderRadius: '10px', textDecoration: 'none', fontWeight: 700, fontSize: '14.5px' }}>
                    + නව දැන්වීමක් පළ කරන්න
                  </a>
                  <a href="/my-ads" style={{ background: '#f1f5f9', color: '#0f172a', padding: '12px 24px', borderRadius: '10px', textDecoration: 'none', fontWeight: 700, fontSize: '14.5px' }}>
                    📋 මගේ දැන්වීම් (My Ads)
                  </a>
                </div>
              </div>
            ) : (
              /* 3. PENDING ADMIN APPROVAL */
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <div style={{ width: '64px', height: '64px', background: '#fef3c7', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '30px', margin: '0 auto 16px' }}>
                  ⏳
                </div>
                <span style={{ background: '#fef3c7', color: '#92400e', fontSize: '12px', fontWeight: 700, padding: '4px 12px', borderRadius: '999px' }}>
                  PENDING ADMIN APPROVAL
                </span>
                <h2 style={{ margin: '14px 0 8px', fontSize: '22px', color: '#0f172a' }}>
                  ඔබගේ Agent අයදුම්පත ලැබී ඇත!
                </h2>
                <p style={{ color: '#475569', fontSize: '14.5px', lineHeight: 1.6, maxWidth: '480px', margin: '0 auto 22px' }}>
                  ස්තූතියි <strong>{existingAgent.full_name}</strong>! අපගේ කණ්ඩායම ඔබගේ තොරතුරු පරීක්ෂා කර අනුමත කළ සැණින් ඔබගේ <strong>Verified Partner Agent ID ({existingAgent.agent_code})</strong> සක්‍රීය වනු ඇත.
                </p>
                <a href="/post-ad" style={{ display: 'inline-block', background: '#0f172a', color: '#ffffff', padding: '11px 22px', borderRadius: '10px', textDecoration: 'none', fontWeight: 600, fontSize: '14px' }}>
                  දැනටමත් දැන්වීමක් පළ කරන්න (Post Ad) →
                </a>
              </div>
            )
          ) : (
            /* 4. AGENT DETAILS REGISTRATION FORM */
            <div>
              <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', marginBottom: '22px' }}>
                <span style={{ background: '#dbeafe', color: '#1e40af', fontSize: '12px', fontWeight: 700, padding: '4px 10px', borderRadius: '999px' }}>
                  STEP 2: AGENT PROFILE DETAILS
                </span>
                <h1 style={{ margin: '10px 0 4px', fontSize: '22px', color: '#0f172a', fontWeight: 800 }}>
                  🤝 දේපළ නියෝජිත ලියාපදිංචිය
                </h1>
                <p style={{ margin: 0, fontSize: '13.5px', color: '#64748b' }}>
                  ලොග් වී ඇති අංකය / ඊමේල්: <strong>{user.email}</strong>
                </p>
              </div>

              <form onSubmit={handleRegister} style={{ display: 'grid', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                    සම්පූර්ණ නම (Full Name) <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="උදා: කමල් පෙරේරා" style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                    ආයතනයේ නම (Agency Name - තිබේ නම් පමණක්)
                  </label>
                  <input type="text" value={agencyName} onChange={(e) => setAgencyName(e.target.value)} placeholder="උදා: Kandy Property Solutions" style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                      ප්‍රධාන දුරකථන අංකය <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0771234567" style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                      WhatsApp අංකය
                    </label>
                    <input type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="0771234567" style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                    ප්‍රධාන වශයෙන් වැඩ කරන දිස්ත්‍රික්කය <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select value={district} onChange={(e) => setDistrict(e.target.value)} style={{ width: '100%', padding: '11px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', background: '#fff' }}>
                    <option value="Kandy">Kandy (මහනුවර)</option>
                    <option value="Colombo">Colombo (කොළඹ)</option>
                    <option value="Gampaha">Gampaha (ගම්පහ)</option>
                    <option value="Kurunegala">Kurunegala (කුරුණෑගල)</option>
                    <option value="Galle">Galle (ගාල්ල)</option>
                    <option value="Matara">Matara (මාතර)</option>
                    <option value="Negombo">Negombo (මීගමුව)</option>
                    <option value="Kalutara">Kalutara (කළුතර)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{ background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)', color: '#ffffff', border: 'none', padding: '14px', borderRadius: '10px', fontSize: '15.5px', fontWeight: 700, cursor: submitting ? 'not-allowed' : 'pointer', marginTop: '8px', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)' }}
                >
                  {submitting ? '⏳ යොමු වෙමින් පවතී...' : '✅ ලියාපදිංචිය සඳහා යොමු කරන්න'}
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}