'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';
import VoiceAdInput, { type ParsedVoiceAdData } from '@/components/VoiceAdInput';
import type { NearbyPlace } from '@/components/PropertyMap';

const LocationPickerMap = dynamic(() => import('@/components/LocationPickerMap'), {
  ssr: false,
});

const QUICK_FEATURES = [
  { label: '🚪 වෙනම ඇතුල්වීම (Separate Entrance)', text: 'Separate entrance available.' },
  { label: '⚡ වෙනම ජල/විදුලි මීටර් (Separate Meters)', text: 'Separate water and electricity meters.' },
  { label: '🛣️ ප්‍රධාන පාරට ආසන්නයි (Close to Main Road)', text: 'Walking distance to main road and bus stop.' },
  { label: '🌿 නිස්කලංක පරිසරය (Calm Environment)', text: 'Located in a safe, quiet residential area.' },
];

const DEFAULT_PROPERTY_IMAGE =
  'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=700&q=80';

const SUPPORTED_CITIES = [
  'Kandy',
  'Colombo',
  'Negombo',
  'Galle',
  'Kurunegala',
  'Matara',
  'Gampaha',
  'Kalutara',
];

const VOICE_GUIDE_HEADER =
  '🎤 කතා කරන්න මෙහෙම (උදා: "මහනුවර පේරාදෙණියේ කාමර 3ක ගෙයක් කුලියට දීමට ඇත, මාසික කුලිය 45000යි")';

const DEFAULT_DESCRIPTION_TEMPLATE = `${VOICE_GUIDE_HEADER}

• විස්තරය (Details): 
• ප්‍රධාන පාරට දුර (Distance to Main Road): 
• ජලය හා විදුලිය (Water & Electricity): 
• ඇතුල්වීම (Entrance): `;

export default function PostAdPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [agentProfile, setAgentProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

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
  const [description, setDescription] = useState(DEFAULT_DESCRIPTION_TEMPLATE);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');

  // Map Pin & Auto Nearby Facilities States
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [nearbyPlaces, setNearbyPlaces] = useState<NearbyPlace[]>([]);

  // Structured Dropdown States
  const [keyMoney, setKeyMoney] = useState('');
  const [parking, setParking] = useState('');
  const [suitableFor, setSuitableFor] = useState('');

  // Image States
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  useEffect(() => {
    const initPage = async () => {
      const { data } = await supabase.auth.getUser();
      const currentUser = data.user;
      if (!currentUser) {
        router.push('/signin');
        return;
      }

      setUser(currentUser);

      if (currentUser?.email) {
        const { data: agentData } = await supabase
          .from('agents')
          .select('*')
          .eq('email', currentUser.email)
          .single();

        if (agentData) {
          setAgentProfile(agentData);
          setContactName(`${agentData.full_name} (${agentData.agency_name || 'Verified Agent'})`);
          setContactPhone(agentData.phone || '');
          setWhatsappPhone(agentData.whatsapp || '');
          if (agentData.district && SUPPORTED_CITIES.includes(agentData.district)) {
            setCity(agentData.district);
          }
        } else {
          const namePart = currentUser.email.split('@')[0];
          setContactName(namePart.charAt(0).toUpperCase() + namePart.slice(1));
        }
      }
      setCheckingAuth(false);
    };

    initPage();
  }, [router]);

  const handleApplyVoiceData = (data: ParsedVoiceAdData) => {
    if (data.title && !title.trim()) {
      setTitle(data.title);
    }

    if (data.price) {
      setPrice(data.price);
    }

    if (data.propType) {
      if (data.propType === 'Boarding') {
        setPropType('Boarding / Room');
      } else if (data.propType === 'Commercial') {
        setPropType('Commercial / Shop');
      } else if (['House', 'Annex', 'Apartment'].includes(data.propType)) {
        setPropType(data.propType);
      }
    }

    if (data.bedrooms) {
      const validBeds = ['1', '2', '3', '4'];
      if (validBeds.includes(data.bedrooms)) {
        setBeds(data.bedrooms);
      } else if (Number(data.bedrooms) >= 5) {
        setBeds('5+');
      }
    }

    if (data.bathrooms) {
      const validBaths = ['1', '2', '3'];
      if (validBaths.includes(data.bathrooms)) {
        setBaths(data.bathrooms);
      } else if (Number(data.bathrooms) >= 4) {
        setBaths('4+');
      }
    }

    if (data.city) {
      if (SUPPORTED_CITIES.includes(data.city)) {
        setCity(data.city);
      } else if (data.district && SUPPORTED_CITIES.includes(data.district)) {
        setCity(data.district);
      }
      if (!address.trim()) {
        setAddress(data.city);
      }
    }

    if (data.description) {
      const spokenText = data.description.trim();
      setDescription((prev) => {
        if (prev.includes('• විස්තරය (Details):')) {
          return prev.replace(
            /• විස්තරය \(Details\):.*/,
            `• විස්තරය (Details): ${spokenText}`
          );
        }
        return prev.trim()
          ? `• විස්තරය (Details): ${spokenText}\n${prev.trim()}`
          : `• විස්තරය (Details): ${spokenText}`;
      });
    }
  };

  const updateDescriptionLine = (prefixKeyword: string, newLine: string) => {
    setDescription((prev) => {
      const cleanedLines = prev
        .split('\n')
        .filter((line) => !line.toLowerCase().includes(prefixKeyword.toLowerCase()));

      const baseText = cleanedLines.join('\n').trimEnd();
      if (!newLine) return baseText;
      return baseText ? `${baseText}\n${newLine}` : newLine;
    });
  };

  const handleKeyMoneyChange = (val: string) => {
    setKeyMoney(val);
    if (!val) updateDescriptionLine('key money', '');
    else if (val === 'No key money') updateDescriptionLine('key money', '• No key money required.');
    else updateDescriptionLine('key money', `• ${val} key money required.`);
  };

  const handleParkingChange = (val: string) => {
    setParking(val);
    if (!val) updateDescriptionLine('parking', '');
    else updateDescriptionLine('parking', `• Parking: ${val}.`);
  };

  const handleSuitableForChange = (val: string) => {
    setSuitableFor(val);
    if (!val) updateDescriptionLine('suitable for', '');
    else updateDescriptionLine('suitable for', `• Suitable for: ${val}.`);
  };

  const handleAddQuickFeature = (featureText: string) => {
    setDescription((prev) => {
      if (prev.includes(featureText)) return prev;
      return prev.trimEnd() ? `${prev.trimEnd()}\n• ${featureText}` : `• ${featureText}`;
    });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const selectedFiles = Array.from(e.target.files);
    setImageFiles((prev) => [...prev, ...selectedFiles].slice(0, 5));
    setImagePreviews((prev) => [...prev, ...selectedFiles.map((f) => URL.createObjectURL(f))].slice(0, 5));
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

      const finalImages =
        uploadedImageUrls.length > 0 ? uploadedImageUrls : [DEFAULT_PROPERTY_IMAGE];

      // Remove voice guide header and untouched blank template lines before saving
      const cleanedDescription = description
        .split('\n')
        .filter(
          (line) =>
            !line.includes(VOICE_GUIDE_HEADER) && !/:\s*$/.test(line.trim())
        )
        .join('\n')
        .trim();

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
        description: cleanedDescription || 'Contact for more details.',
        contact_name: contactName,
        contact_phone: contactPhone,
        whatsapp_phone: whatsappPhone || null,
        agent_code: agentProfile ? agentProfile.agent_code : null,
        user_email: currentUser?.email || null,
        status: 'pending',
        lat: lat ?? null,
        lng: lng ?? null,
        nearby_places: nearbyPlaces,
        image_url: finalImages[0],
        images: finalImages,
      };

      const { error: insertError } = await supabase.from('properties').insert([propertyData]);
      if (insertError) throw insertError;

      alert('🎉 ඔබගේ දැන්වීම සාර්ථකව යොමු කරන ලදී!\n\nAdmin අනුමැතිය ලැබුණු සැණින් වෙබ් අඩවියේ පළ වනු ඇත.');
      router.push('/my-ads');
    } catch (err: any) {
      alert('දෝෂයක් ඇති විය (Error): ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', color: '#475569' }}>
        ⏳ පරීක්ෂා කරමින් පවතී...
      </div>
    );
  }

  return (
    <div style={{ background: '#f8fafc', minHeight: '100vh', paddingBottom: '60px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <Header user={user} />

      <div style={{ maxWidth: '920px', margin: '0 auto', padding: '28px 20px' }}>
        <div style={{ background: '#ffffff', padding: '28px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
          <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ background: '#d1fae5', color: '#065f46', fontSize: '12px', fontWeight: 700, padding: '4px 10px', borderRadius: '999px' }}>
                100% FREE AD
              </span>
              {agentProfile && (
                <span style={{ background: '#dbeafe', color: '#1e40af', fontSize: '12px', fontWeight: 700, padding: '4px 10px', borderRadius: '999px' }}>
                  ✅ Verified Partner Agent ({agentProfile.agent_code})
                </span>
              )}
            </div>
            <h1 style={{ margin: '10px 0 4px', fontSize: '23px', color: '#0f172a' }}>
              🏡 ඔබගේ දේපළ පිළිබඳ විස්තර ඇතුළත් කරන්න
            </h1>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '22px' }}>
            {/* 1. Basic Details */}
            <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ margin: '0 0 14px', fontSize: '15.5px', color: '#0f172a' }}>1️⃣ නිවසේ මූලික විස්තර (Basic Details)</h3>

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
                      <option value="Commercial / Shop">Commercial / Shop (කඩ කාමරයක් / කාර්යාලයක්)</option>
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
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>🛏️ නිදන කාමර (Beds)</label>
                    <select value={beds} onChange={(e) => setBeds(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}>
                      <option value="Studio">Studio (1 Room)</option>
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4">4</option>
                      <option value="5+">5+</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>🚿 නාන කාමර (Baths)</label>
                    <select value={baths} onChange={(e) => setBaths(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}>
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4+">4+</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>📐 ප්‍රමාණය (Size)</label>
                    <input type="text" value={area} onChange={(e) => setArea(e.target.value)} placeholder="උදා: 1200 sqft" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Location, Map Pin & Rent */}
            <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ margin: '0 0 14px', fontSize: '15.5px', color: '#0f172a' }}>2️⃣ ප්‍රදේශය, Map Pin සහ මාසික කුලිය (Location & Rent)</h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>නගරය (City) <span style={{ color: '#ef4444' }}>*</span></label>
                  <select value={city} onChange={(e) => setCity(e.target.value)} style={{ width: '100%', padding: '11px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', background: '#fff' }}>
                    <option value="Kandy">Kandy (මහනුවර)</option>
                    <option value="Colombo">Colombo (කොළඹ)</option>
                    <option value="Negombo">Negombo (මීගමුව)</option>
                    <option value="Galle">Galle (ගාල්ල)</option>
                    <option value="Kurunegala">Kurunegala (කුරුණෑගල)</option>
                    <option value="Matara">Matara (මාතර)</option>
                    <option value="Gampaha">Gampaha (ගම්පහ)</option>
                    <option value="Kalutara">Kalutara (කළුතර)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>මාසික කුලිය රු. (Monthly Rent LKR) <span style={{ color: '#ef4444' }}>*</span></label>
                  <input type="number" required min="1000" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="උදා: 35000" style={{ width: '100%', padding: '11px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>ප්‍රදේශය / පාර (Street / Suburb) <span style={{ color: '#ef4444' }}>*</span></label>
                <input type="text" required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="උදා: Peradeniya Road, Katugastota" style={{ width: '100%', padding: '11px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
              </div>

              {/* Interactive Map Pin + Auto Nearby Places */}
              <LocationPickerMap
                lat={lat}
                lng={lng}
                nearbyPlaces={nearbyPlaces}
                onLocationChange={(data) => {
                  setLat(data.lat);
                  setLng(data.lng);
                  setNearbyPlaces(data.nearbyPlaces);
                }}
              />
            </div>

            {/* 3. Features & Description */}
            <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ margin: '0 0 6px', fontSize: '15.5px', color: '#0f172a' }}>3️⃣ පහසුකම් සහ අමතර විස්තර</h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', background: '#ffffff', padding: '14px', borderRadius: '10px', border: '1px solid #cbd5e1', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#1e293b', marginBottom: '5px' }}>💰 අත්තිකාරම් (Key Money)</label>
                  <select value={keyMoney} onChange={(e) => handleKeyMoneyChange(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #94a3b8', fontSize: '13px', background: '#f8fafc' }}>
                    <option value="">-- තෝරන්න --</option>
                    <option value="No key money">අත්තිකාරම් නැත</option>
                    <option value="1 month">මාස 1ක්</option>
                    <option value="2 months">මාස 2ක්</option>
                    <option value="3 months">මාස 3ක්</option>
                    <option value="6 months">මාස 6ක්</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#1e293b', marginBottom: '5px' }}>🚗 වාහන නැවැත්වීම</label>
                  <select value={parking} onChange={(e) => handleParkingChange(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #94a3b8', fontSize: '13px', background: '#f8fafc' }}>
                    <option value="">-- තෝරන්න --</option>
                    <option value="Not available">පහසුකම් නැත</option>
                    <option value="Bike / Three-wheeler only">බයික් / ත්‍රීවීල් පමණයි</option>
                    <option value="Available for 1 Car">කාර් 1ක් සඳහා</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#1e293b', marginBottom: '5px' }}>👥 සුදුසු කා සඳහාද</label>
                  <select value={suitableFor} onChange={(e) => handleSuitableForChange(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #94a3b8', fontSize: '13px', background: '#f8fafc' }}>
                    <option value="">-- තෝරන්න --</option>
                    <option value="Anyone">ඕනෑම අයෙකුට</option>
                    <option value="Small Family">පවුලකට</option>
                    <option value="Working Professionals">රැකියා කරන අයට</option>
                    <option value="Students">සිසුන්ට</option>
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

              {/* Description Box ඇතුළේම Guide + Format Reset + Voice Auto-Fill + Textarea */}
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '12px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                    marginBottom: '10px',
                  }}
                >
                  <span style={{ fontSize: '12.5px', color: '#334155', fontWeight: 700 }}>
                    📝 පහත Box එක ඇතුළේ Voice Auto-Fill හෝ Format එක භාවිතා කර විස්තර ඇතුළත් කරන්න:
                  </span>
                  <button
                    type="button"
                    onClick={() => setDescription(DEFAULT_DESCRIPTION_TEMPLATE)}
                    style={{
                      background: '#e2e8f0',
                      color: '#334155',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '5px 10px',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    📋 Format එක නැවත දාන්න
                  </button>
                </div>

                <VoiceAdInput compact onApplyParsedData={handleApplyVoiceData} />

                <textarea
                  rows={8}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="වැඩිදුර විස්තර මෙහි සඳහන් කරන්න..."
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '14px',
                    lineHeight: 1.6,
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* 4. Photos & Contact */}
            <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'grid', gap: '18px' }}>
              <h3 style={{ margin: 0, fontSize: '15.5px', color: '#0f172a' }}>4️⃣ ඡායාරූප සහ සම්බන්ධතා තොරතුරු (Photos & Contact)</h3>

              <div>
                <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>📸 ඡායාරූප එකතු කරන්න (උපරිම 5ක්)</label>
                <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', border: '2px dashed #94a3b8', borderRadius: '10px', background: '#ffffff', cursor: 'pointer', textAlign: 'center' }}>
                  <span style={{ fontSize: '26px', marginBottom: '4px' }}>📷</span>
                  <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#0f172a' }}>ඡායාරූප තේරීමට මෙතැන ක්ලික් කරන්න</span>
                  <input type="file" accept="image/*" multiple onChange={handleImageChange} style={{ display: 'none' }} />
                </label>

                {imagePreviews.length > 0 && (
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '10px' }}>
                    {imagePreviews.map((src, idx) => (
                      <div key={idx} style={{ position: 'relative' }}>
                        <img src={src} alt="Preview" style={{ width: '80px', height: '65px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                        <button type="button" onClick={() => removeSelectedImage(idx)} style={{ position: 'absolute', top: '-6px', right: '-6px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '50%', width: '20px', height: '20px', fontSize: '11px', cursor: 'pointer', fontWeight: 700 }}>✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>සම්බන්ධ වන නම (Contact Name) <span style={{ color: '#ef4444' }}>*</span></label>
                  <input type="text" required value={contactName} onChange={(e) => setContactName(e.target.value)} style={{ width: '100%', padding: '11px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>ප්‍රධාන දුරකථන අංකය <span style={{ color: '#ef4444' }}>*</span></label>
                  <input type="tel" required value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} style={{ width: '100%', padding: '11px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>📱 අමතර දුරකථන හෝ WhatsApp අංකය (Optional)</label>
                <input type="tel" value={whatsappPhone} onChange={(e) => setWhatsappPhone(e.target.value)} placeholder="උදා: 071 987 6543" style={{ width: '100%', padding: '11px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ background: '#059669', color: '#ffffff', border: 'none', padding: '15px', borderRadius: '10px', fontSize: '16px', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer' }}
            >
              {loading ? '⏳ දැන්වීම යොමු වෙමින් පවතී...' : '🚀 දැන්වීම පළ කරන්න (Submit Ad Free)'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}