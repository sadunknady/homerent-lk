'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

const ADMIN_WHATSAPP_NUMBER = '94770000000';

const QUICK_FEATURES = [
  { label: '🚪 වෙනම ඇතුල්වීම (Separate Entrance)', text: 'Separate entrance available.' },
  { label: '⚡ වෙනම ජල/විදුලි මීටර් (Separate Meters)', text: 'Separate water and electricity meters.' },
  { label: '🛣️ ප්‍රධාන පාරට ආසන්නයි (Close to Main Road)', text: 'Walking distance to main road and bus stop.' },
  { label: '🌿 නිස්කලංක පරිසරය (Calm Environment)', text: 'Located in a safe, quiet residential area.' },
];

export default function PostAdPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Form States
  const [title, setTitle] = useState('');
  const [propType, setPropType] = useState('House');
  const [furnishing, setFurnishing] = useState('Unfurnished');
  const [city, setCity] = useState('Kandy');
  const [address, setAddress] = useState('');
  const [price, setPrice] = useState('');
  const [beds, setBeds] = useState('2');
  const [baths, setBaths] = useState('1');
  const [area, setArea] = useState('');
  const [description, setDescription] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  // Structured Dropdown States
  const [keyMoney, setKeyMoney] = useState('');
  const [parking, setParking] = useState('');
  const [suitableFor, setSuitableFor] = useState('');

  // Image States (House Photos)
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      if (data.user?.email && !contactName) {
        const namePart = data.user.email.split('@')[0];
        setContactName(namePart.charAt(0).toUpperCase() + namePart.slice(1));
      }
    });
  }, []);

  const updateDescriptionLine = (prefixKeyword: string, newLine: string) => {
    setDescription((prev) => {
      const cleanedLines = prev
        .split('\n')
        .filter((line) => !line.toLowerCase().includes(prefixKeyword.toLowerCase()));

      const baseText = cleanedLines.join('\n').trim();
      if (!newLine) return baseText;
      return baseText ? `${baseText}\n${newLine}` : newLine;
    });
  };

  const handleKeyMoneyChange = (val: string) => {
    setKeyMoney(val);
    if (!val) {
      updateDescriptionLine('key money', '');
    } else if (val === 'No key money') {
      updateDescriptionLine('key money', '• No key money required.');
    } else {
      updateDescriptionLine('key money', `• ${val} key money required.`);
    }
  };

  const handleParkingChange = (val: string) => {
    setParking(val);
    if (!val) {
      updateDescriptionLine('parking', '');
    } else {
      updateDescriptionLine('parking', `• Parking: ${val}.`);
    }
  };

  const handleSuitableForChange = (val: string) => {
    setSuitableFor(val);
    if (!val) {
      updateDescriptionLine('suitable for', '');
    } else {
      updateDescriptionLine('suitable for', `• Suitable for: ${val}.`);
    }
  };

  const handleAddQuickFeature = (featureText: string) => {
    setDescription((prev) => {
      if (prev.includes(featureText)) return prev;
      return prev.trim() ? `${prev.trim()}\n• ${featureText}` : `• ${featureText}`;
    });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const selectedFiles = Array.from(e.target.files);
    
    setImageFiles((prev) => {
      const combined = [...prev, ...selectedFiles];
      return combined.slice(0, 5);
    });

    setImagePreviews((prev) => {
      const newPreviews = selectedFiles.map((file) => URL.createObjectURL(file));
      const combinedPreviews = [...prev, ...newPreviews];
      return combinedPreviews.slice(0, 5);
    });

    e.target.value = '';
  };

  const removeSelectedImage = (index: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      const uploadedImageUrls: string[] = [];

      for (const file of imageFiles) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
        const filePath = `ads/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('property-images')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('property-images')
          .getPublicUrl(filePath);

        uploadedImageUrls.push(publicUrlData.publicUrl);
      }

      const propertyData = {
        title,
        prop_type: propType,
        furnishing,
        city,
        address,
        price: Number(price),
        beds,
        baths,
        area: area || 'Not specified',
        description: description || 'Contact owner for more details.',
        contact_name: contactName,
        contact_phone: contactPhone,
        user_email: currentUser?.email || null,
        status: 'pending',
        images:
          uploadedImageUrls.length > 0
            ? uploadedImageUrls
            : ['https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=700&q=80'],
      };

      const { error: insertError } = await supabase.from('properties').insert([propertyData]);
      if (insertError) throw insertError;

      alert(
        '🎉 ඔබගේ දැන්වීම සාර්ථකව යොමු කරන ලදී!\n\nAdmin අනුමැතිය ලැබුණු සැණින් වෙබ් අඩවියේ සහ Facebook පිටුවේ පළ වනු ඇත.'
      );
      router.push(currentUser ? '/my-ads' : '/');
    } catch (err: any) {
      alert('දෝෂයක් ඇති විය (Error): ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const whatsappHelpUrl = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    'ආයුබෝවන් homerent.lk! මට මගේ නිවස/දේපළ කුලියට දීමට දැන්වීමක් පළ කරගැනීමට උදව් අවශ්‍යයි.'
  )}`;

  return (
    
    <div style={{ background: '#f8fafc', minHeight: '100vh', paddingBottom: '60px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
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

      {/* Main Layout */}
      <div
        style={{
          maxWidth: '1040px',
          margin: '0 auto',
          padding: '28px 20px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '24px',
          alignItems: 'start',
        }}
      >
        {/* Left Form */}
        <div
          style={{
            gridColumn: 'span 2',
            background: '#ffffff',
            padding: '28px',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
          }}
        >
          <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', marginBottom: '24px' }}>
            <span
              style={{
                background: '#d1fae5',
                color: '#065f46',
                fontSize: '12px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '999px',
              }}
            >
              100% නොමිලේ දැන්වීම් පළ කරන්න (FREE AD)
            </span>
            <h1 style={{ margin: '10px 0 4px', fontSize: '23px', color: '#0f172a' }}>
              🏡 ඔබගේ දේපළ පිළිබඳ විස්තර ඇතුළත් කරන්න
            </h1>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#64748b' }}>
              පහත පියවර සරලව පුරවන්න. ඉංග්‍රීසි හෝ සිංහල භාෂාවෙන් විස්තර ඇතුළත් කළ හැක.
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '22px' }}>
            {/* 1. Basic Details */}
            <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ margin: '0 0 14px', fontSize: '15.5px', color: '#0f172a' }}>
                1️⃣ නිවසේ / දේපළේ මූලික විස්තර (Basic Details)
              </h3>

              <div style={{ display: 'grid', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                    දැන්වීමේ මාතෘකාව (Ad Title) <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="උදා: 2 Bedroom Upstairs Annex for Rent in Kandy"
                    style={{ width: '100%', padding: '11px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                      දේපළ වර්ගය (Property Type)
                    </label>
                    <select
                      value={propType}
                      onChange={(e) => setPropType(e.target.value)}
                      style={{ width: '100%', padding: '11px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', background: '#fff' }}
                    >
                      <option value="House">House (නිවසක්)</option>
                      <option value="Annex">Annex (ඇනෙක්සියක්)</option>
                      <option value="Apartment">Apartment (මහල් නිවාසයක්)</option>
                      <option value="Boarding / Room">Boarding / Room (බෝඩිමක් / කාමරයක්)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                      ගෘහ භාණ්ඩ (Furnishing)
                    </label>
                    <select
                      value={furnishing}
                      onChange={(e) => setFurnishing(e.target.value)}
                      style={{ width: '100%', padding: '11px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', background: '#fff' }}
                    >
                      <option value="Unfurnished">Unfurnished (ගෘහ භාණ්ඩ නොමැත)</option>
                      <option value="Furnished">Furnished (ගෘහ භාණ්ඩ සහිතයි)</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                      🛏️ නිදන කාමර (Beds)
                    </label>
                    <select
                      value={beds}
                      onChange={(e) => setBeds(e.target.value)}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}
                    >
                      <option value="Studio">Studio (1 Room)</option>
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4">4</option>
                      <option value="5+">5+</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                      🚿 නාන කාමර (Baths)
                    </label>
                    <select
                      value={baths}
                      onChange={(e) => setBaths(e.target.value)}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}
                    >
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4+">4+</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                      📐 ප්‍රමාණය (Size - Optional)
                    </label>
                    <input
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="උදා: 1200 sqft"
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Location & Rent */}
            <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ margin: '0 0 14px', fontSize: '15.5px', color: '#0f172a' }}>
                2️⃣ ප්‍රදේශය සහ මාසික කුලිය (Location & Monthly Rent)
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                    නගරය (City) <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    style={{ width: '100%', padding: '11px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', background: '#fff' }}
                  >
                    <option value="Kandy">Kandy (මහනුවර)</option>
                    <option value="Colombo">Colombo (කොළඹ)</option>
                    <option value="Negombo">Negombo (මීගමුව)</option>
                    <option value="Galle">Galle (ගාල්ල)</option>
                    <option value="Kurunegala">Kurunegala (කුරුණෑගල)</option>
                    <option value="Matara">Matara (මාතර)</option>
                    <option value="Gampaha">Gampaha (ගම්පහ)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                    මාසික කුලිය රු. (Monthly Rent LKR) <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1000"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="උදා: 35000"
                    style={{ width: '100%', padding: '11px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                  ප්‍රදේශය / පාර (Street / Suburb) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="උදා: Peradeniya Road, Katugastota"
                  style={{ width: '100%', padding: '11px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                />
              </div>
            </div>

            {/* 3. Features & Description */}
            <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ margin: '0 0 6px', fontSize: '15.5px', color: '#0f172a' }}>
                3️⃣ පහසුකම් සහ අමතර විස්තර (Features & Description)
              </h3>
              <p style={{ margin: '0 0 14px', fontSize: '12.5px', color: '#64748b' }}>
                👇 පහත ඇති Dropdowns වලින් තෝරා ගැනීමෙන් ටයිප් නොකරම විස්තරයට එකතු කරගත හැක:
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '12px',
                  background: '#ffffff',
                  padding: '14px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  marginBottom: '14px',
                }}
              >
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#1e293b', marginBottom: '5px' }}>
                    💰 අත්තිකාරම් (Key Money)
                  </label>
                  <select
                    value={keyMoney}
                    onChange={(e) => handleKeyMoneyChange(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #94a3b8', fontSize: '13px', background: '#f8fafc', color: '#0f172a', cursor: 'pointer' }}
                  >
                    <option value="">-- තෝරන්න (Select) --</option>
                    <option value="No key money">අත්තිකාරම් නැත (No Key Money)</option>
                    <option value="1 month">මාස 1ක් (1 Month)</option>
                    <option value="2 months">මාස 2ක් (2 Months)</option>
                    <option value="3 months">මාස 3ක් (3 Months)</option>
                    <option value="4 months">මාස 4ක් (4 Months)</option>
                    <option value="6 months">මාස 6ක් (6 Months)</option>
                    <option value="1 year">අවුරුදු 1ක් (1 Year)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#1e293b', marginBottom: '5px' }}>
                    🚗 වාහන නැවැත්වීම (Parking)
                  </label>
                  <select
                    value={parking}
                    onChange={(e) => handleParkingChange(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #94a3b8', fontSize: '13px', background: '#f8fafc', color: '#0f172a', cursor: 'pointer' }}
                  >
                    <option value="">-- තෝරන්න (Select) --</option>
                    <option value="Not available">පහසුකම් නැත (No Parking)</option>
                    <option value="Bike / Three-wheeler only">බයික් / ත්‍රීවීල් පමණයි (Bike/3-Wheel)</option>
                    <option value="Available for 1 Car">කාර් 1ක් සඳහා (1 Car Space)</option>
                    <option value="Available for Multiple Vehicles">වාහන කිහිපයක් සඳහා (Multiple Vehicles)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#1e293b', marginBottom: '5px' }}>
                    👥 සුදුසු කා සඳහාද (Suitable For)
                  </label>
                  <select
                    value={suitableFor}
                    onChange={(e) => handleSuitableForChange(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #94a3b8', fontSize: '13px', background: '#f8fafc', color: '#0f172a', cursor: 'pointer' }}
                  >
                    <option value="">-- තෝරන්න (Select) --</option>
                    <option value="Anyone">ඕනෑම අයෙකුට (Anyone)</option>
                    <option value="Small Family">පවුලකට (Family)</option>
                    <option value="Working Couple">යුවලකට (Couple)</option>
                    <option value="Working Professionals (Ladies / Gents)">රැකියා කරන අයට (Working Professionals)</option>
                    <option value="University / School Students">සිසුන්ට (Students)</option>
                    <option value="Ladies Only">කාන්තාවන්ට පමණයි (Ladies Only)</option>
                    <option value="Gents Only">පිරිමි අයට පමණයි (Gents Only)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                {QUICK_FEATURES.map((feat) => (
                  <button
                    key={feat.text}
                    type="button"
                    onClick={() => handleAddQuickFeature(feat.text)}
                    style={{
                      background: description.includes(feat.text) ? '#d1fae5' : '#ffffff',
                      color: description.includes(feat.text) ? '#065f46' : '#334155',
                      border: description.includes(feat.text) ? '1px solid #10b981' : '1px solid #cbd5e1',
                      borderRadius: '999px',
                      padding: '6px 12px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {description.includes(feat.text) ? '✓ ' : '+ '}
                    {feat.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="නිවස පිළිබඳ වැඩිදුර විස්තර මෙහි සඳහන් කරන්න..."
                style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', fontFamily: 'inherit' }}
              />
            </div>

            {/* 4. Photos & Contact */}
            <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'grid', gap: '18px' }}>
              <h3 style={{ margin: 0, fontSize: '15.5px', color: '#0f172a' }}>
                4️⃣ ඡායාරූප සහ සම්බන්ධතා තොරතුරු (Photos & Contact)
              </h3>

              {/* Property Images Upload */}
              <div>
                <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                  📸 නිවසේ ඡායාරූප එකතු කරන්න (උපරිම 5ක්) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px',
                    border: '2px dashed #94a3b8',
                    borderRadius: '10px',
                    background: '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <span style={{ fontSize: '26px', marginBottom: '4px' }}>📷</span>
                  <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#0f172a' }}>ඡායාරූප තේරීමට මෙතැන ක්ලික් කරන්න</span>
                  <input type="file" accept="image/*" multiple onChange={handleImageChange} style={{ display: 'none' }} />
                </label>

                {imagePreviews.length > 0 && (
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '10px' }}>
                    {imagePreviews.map((src, idx) => (
                      <div key={idx} style={{ position: 'relative' }}>
                        <img src={src} alt="Preview" style={{ width: '80px', height: '65px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                        <button
                          type="button"
                          onClick={() => removeSelectedImage(idx)}
                          style={{ position: 'absolute', top: '-6px', right: '-6px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '50%', width: '20px', height: '20px', fontSize: '11px', cursor: 'pointer', fontWeight: 700 }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                    ඔබගේ නම (Contact Name) <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="උදා: කමල් පෙරේරා"
                    style={{ width: '100%', padding: '11px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                    දුරකථන / WhatsApp අංකය <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="උදා: 077 123 4567"
                    style={{ width: '100%', padding: '11px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              style={{
                background: '#059669',
                color: '#ffffff',
                border: 'none',
                padding: '15px',
                borderRadius: '10px',
                fontSize: '16px',
                fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
              }}
            >
              {loading ? '⏳ දැන්වීම යොමු වෙමින් පවතී...' : '🚀 දැන්වීම පළ කරන්න (Submit Ad Free)'}
            </button>
          </form>
        </div>

        {/* Right Column: Tips & WhatsApp Help */}
        <div style={{ display: 'grid', gap: '18px' }}>
          <div style={{ background: '#ffffff', padding: '22px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '16px', color: '#0f172a' }}>💡 ඉක්මනින්ම කුලියට දීමට උපදෙස්</h3>
            <ul style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '10px', fontSize: '13.5px', color: '#475569', lineHeight: 1.5 }}>
              <li><strong>පැහැදිලි ඡායාරූප:</strong> නිවසේ හොඳ ෆොටෝ දමන්න. ඡායාරූප ඇති දැන්වීම් වලට වැඩි ඇමතුම් ලැබේ.</li>
              <li><strong>නිවැරදි තොරතුරු:</strong> මාසික කුලිය සහ පහසුකම් නිවැරදිව තෝරන්න.</li>
              <li><strong>Facebook ප්‍රචාරණය:</strong> අනුමත වූ පසු අපේ අපේ FB පිටුවෙත් පළ වේ.</li>
            </ul>
          </div>

          <div style={{ background: '#ecfdf5', padding: '22px', borderRadius: '16px', border: '1px solid #a7f3d0', textAlign: 'center' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>💬</div>
            <h4 style={{ margin: '0 0 6px', fontSize: '15.5px', color: '#065f46' }}>දැන්වීම දාන්න අපහසුද?</h4>
            <p style={{ margin: '0 0 14px', fontSize: '13px', color: '#047857', lineHeight: 1.5 }}>
              ඡායාරූප සහ විස්තර WhatsApp එකට එවන්න, අපි පළ කර දෙන්නම්!
            </p>
            <a
              href={whatsappHelpUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: 'inline-block', width: '100%', background: '#10b981', color: '#ffffff', padding: '11px 16px', borderRadius: '10px', fontSize: '14px', fontWeight: 700, textDecoration: 'none' }}
            >
              📲 WhatsApp හරහා විස්තර එවන්න
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}