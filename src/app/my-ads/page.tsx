'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';

export default function MyAdsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [ads, setAds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [myAdsCount, setMyAdsCount] = useState<number>(0);

  // Edit Modal States
  const [editingAd, setEditingAd] = useState<any>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editWhatsapp, setEditWhatsapp] = useState('');

  const fetchUserAds = async (email: string) => {
    setLoading(true);
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('user_email', email)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setAds(data);
      const pendingCount = data.filter((ad) => ad.status === 'pending').length;
      setMyAdsCount(pendingCount);
    } else {
      setAds([]);
      setMyAdsCount(0);
    }
    setLoading(false);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const currentUser = data.user;
      setUser(currentUser);
      if (currentUser?.email) {
        fetchUserAds(currentUser.email);
      } else {
        setLoading(false);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser?.email) {
        fetchUserAds(currentUser.email);
      } else {
        setAds([]);
        setMyAdsCount(0);
        setLoading(false);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setAds([]);
    setMyAdsCount(0);
    router.push('/');
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('ඔබට මෙම දැන්වීම ඉවත් කිරීමට අවශ්‍ය බව විශ්වාසද?')) return;

    try {
      const { error } = await supabase.from('properties').delete().eq('id', id);
      if (error) throw error;
      const updatedAds = ads.filter((item) => item.id !== id);
      setAds(updatedAds);
      setMyAdsCount(updatedAds.filter((ad) => ad.status === 'pending').length);
      alert('දැන්වීම සාර්ථකව ඉවත් කරන ලදී.');
    } catch (err: any) {
      alert('දෝෂයක් ඇති විය: ' + err.message);
    }
  };

  const openEditModal = (ad: any) => {
    setEditingAd(ad);
    setEditTitle(ad.title);
    setEditPrice(ad.price);
    setEditPhone(ad.contact_phone || '');
    setEditWhatsapp(ad.whatsapp_phone || '');
  };

  const handleUpdateAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAd) return;

    try {
      const { error } = await supabase
        .from('properties')
        .update({
          title: editTitle,
          price: Number(editPrice),
          contact_phone: editPhone,
          whatsapp_phone: editWhatsapp,
          status: 'pending', // සංශෝධනය කළ පසු නැවත Admin අනුමැතියට යැවේ
        })
        .eq('id', editingAd.id);

      if (error) throw error;

      alert('✅ දැන්වීම සාර්ථකව යාවත්කාලීන කරන ලදී! Admin අනුමැතියෙන් පසු එය නැවත සක්‍රීය වේ.');
      setEditingAd(null);
      if (user?.email) fetchUserAds(user.email);
    } catch (err: any) {
      alert('Update දෝෂයක් ඇති විය: ' + err.message);
    }
  };

  return (
    <div style={{ background: '#f8fafc', minHeight: '100vh', fontFamily: 'system-ui, -apple-system, sans-serif', paddingBottom: '60px' }}>
      <Header user={user} myAdsCount={myAdsCount} onSignOut={handleSignOut} />

      <main style={{ maxWidth: '1000px', margin: '30px auto', padding: '0 20px' }}>
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ margin: '0 0 4px', fontSize: '22px', color: '#0f172a', fontWeight: 700 }}>
            📋 My Advertisements & Broker Management
          </h2>
          <p style={{ margin: 0, fontSize: '13.5px', color: '#64748b' }}>
            Manage, edit or delete your property advertisements easily.
          </p>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#64748b', fontSize: '15px' }}>⏳ දත්ත ලබාගනිමින් පවතී...</div>
        ) : !user ? (
          <div style={{ background: '#fff', padding: '40px', borderRadius: '12px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
            <p style={{ fontSize: '15px', color: '#475569', marginBottom: '16px' }}>ඔබගේ දැන්වීම් බැලීමට කරුණාකර Sign in වන්න.</p>
            <a href="/signin" style={{ background: '#0f172a', color: '#fff', padding: '10px 20px', borderRadius: '8px', textDecoration: 'none', fontWeight: 600 }}>Sign In</a>
          </div>
        ) : ads.length === 0 ? (
          <div style={{ background: '#fff', padding: '50px 20px', borderRadius: '16px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '36px' }}>🏡</span>
            <h3 style={{ margin: '12px 0 6px', fontSize: '18px', color: '#0f172a' }}>No Advertisements Yet</h3>
            <a href="/post-ad" style={{ display: 'inline-block', background: '#059669', color: '#fff', padding: '10px 22px', borderRadius: '8px', textDecoration: 'none', fontWeight: 700, marginTop: '14px' }}>+ Post Your First Ad Free</a>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '16px' }}>
            {ads.map((ad) => (
              <div key={ad.id} style={{ background: '#fff', borderRadius: '12px', padding: '18px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <img src={ad.images?.[0] || 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=300&q=80'} alt={ad.title} style={{ width: '90px', height: '70px', objectFit: 'cover', borderRadius: '8px' }} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: ad.status === 'approved' ? '#d1fae5' : '#fef3c7', color: ad.status === 'approved' ? '#065f46' : '#92400e' }}>
                        {ad.status === 'approved' ? 'Active / Approved' : 'Pending Review'}
                      </span>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>{ad.prop_type}</span>
                    </div>
                    <h4 style={{ margin: '0 0 4px', fontSize: '15px', color: '#0f172a', fontWeight: 700 }}>{ad.title}</h4>
                    <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>📍 {ad.city} | Rs. {Number(ad.price).toLocaleString()} /month</p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {ad.status === 'approved' && (
                    <a href={`/property/${ad.id}`} target="_blank" rel="noopener noreferrer" style={{ background: '#f1f5f9', color: '#1e293b', padding: '8px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, textDecoration: 'none' }}>
                      View Live ↗
                    </a>
                  )}
                  {/* Edit Button */}
                  <button onClick={() => openEditModal(ad)} style={{ background: '#e0f2fe', color: '#0369a1', border: 'none', padding: '8px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                    Edit ✍️
                  </button>
                  <button onClick={() => handleDelete(ad.id)} style={{ background: '#fee2e2', color: '#991b1b', border: 'none', padding: '8px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Edit Modal Popup */}
        {editingAd && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
            <div style={{ background: '#fff', padding: '24px', borderRadius: '16px', maxWidth: '500px', width: '100%', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
              <h3 style={{ margin: '0 0 16px', fontSize: '18px', color: '#0f172a' }}>✏️ Edit Advertisement</h3>
              
              <form onSubmit={handleUpdateAd} style={{ display: 'grid', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Ad Title</label>
                  <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Monthly Rent (Rs.)</label>
                  <input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Primary Phone</label>
                  <input type="text" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>WhatsApp / Alternative Phone</label>
                  <input type="text" value={editWhatsapp} onChange={(e) => setEditWhatsapp(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                  <button type="button" onClick={() => setEditingAd(null)} style={{ background: '#e2e8f0', color: '#334155', border: 'none', padding: '10px 16px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
                  <button type="submit" style={{ background: '#059669', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}>Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}