'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';

const WHATSAPP_NUMBER = '94771505481';

const MESSAGE_CATEGORIES = [
  { value: 'Bug / Issue', label: '🐛 වෙබ් අඩවියේ අඩුපාඩුවක් (Bug / Issue)' },
  { value: 'Suggestion', label: '💡 අලුත් අදහසක් / යෝජනාවක් (Suggestion)' },
  { value: 'Ad / Agent Support', label: '🏠 දැන්වීම් හෝ Agent සහාය (Ad / Agent Support)' },
  { value: 'General Inquiry', label: '✉️ සාමාන්‍ය පණිවිඩයක් (General Inquiry)' },
];

export default function ContactPage() {
  const [user, setUser] = useState<any>(null);
  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [category, setCategory] = useState('Bug / Issue');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        setUser(data.user);
        if (data.user.email) {
          setContactInfo((prev) => prev || data.user.email || '');
        }
        const metaName = data.user.user_metadata?.full_name;
        if (metaName) {
          setName((prev) => prev || metaName);
        }
      }
    };
    loadUser();
  }, []);

  const buildWhatsAppUrl = () => {
    const text = [
      `*HomeRent.lk — Message / Feedback*`,
      `• *Category:* ${category}`,
      name.trim() ? `• *Name:* ${name.trim()}` : null,
      contactInfo.trim() ? `• *Contact:* ${contactInfo.trim()}` : null,
      `• *Message:* ${message.trim() || '(No message typed yet)'}`,
    ]
      .filter(Boolean)
      .join('\n');

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contactInfo.trim() || !message.trim()) {
      alert('කරුණාකර නම, සම්බන්ධ කරගත හැකි තොරතුරු සහ පණිවිඩය ඇතුළත් කරන්න.');
      return;
    }

    setSubmitting(true);
    setSubmittedSuccess(false);

    try {
      const { error } = await supabase.from('contact_messages').insert([
        {
          name: name.trim(),
          contact_info: contactInfo.trim(),
          category,
          message: message.trim(),
          page_url: typeof window !== 'undefined' ? window.location.href : '/contact',
          user_email: user?.email || null,
          status: 'new',
        },
      ]);

      if (error) throw error;

      setSubmittedSuccess(true);
      setMessage('');
    } catch (err: any) {
      alert('පණිවිඩය යැවීමේදී දෝෂයක් ඇති විය: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        background: '#f8fafc',
        minHeight: '100vh',
        paddingBottom: '60px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <Header user={user} />

      <main style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 20px' }}>
        <div
          style={{
            background: '#ffffff',
            borderRadius: '18px',
            border: '1px solid #e2e8f0',
            padding: '28px',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '18px', marginBottom: '24px' }}>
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
              CONTACT & FEEDBACK
            </span>
            <h1 style={{ margin: '10px 0 6px', fontSize: '24px', color: '#0f172a' }}>
              ✉️ අප හා සම්බන්ධ වන්න / අඩුපාඩු සහ අදහස් එවන්න
            </h1>
            <p style={{ margin: 0, fontSize: '14px', color: '#475569', lineHeight: 1.6 }}>
              HomeRent.lk භාවිතා කරද්දී යම් අඩුපාඩුවක් (bug) දුටුවොත්, අලුත් feature එකක් ගැන අදහසක් ඇත්නම්,
              හෝ දැන්වීම් සම්බන්ධ ගැටලුවක් ඇත්නම් පහත form එක හරහා හෝ WhatsApp හරහා කෙළින්ම එවන්න.
            </p>
          </div>

          {submittedSuccess && (
            <div
              style={{
                background: '#ecfdf5',
                border: '1px solid #10b981',
                color: '#065f46',
                padding: '14px 16px',
                borderRadius: '12px',
                marginBottom: '20px',
                fontSize: '14px',
                fontWeight: 600,
              }}
            >
              ✅ ස්තූතියි! ඔබගේ පණිවිඩය සාර්ථකව ලැබුණා. අපි ඉක්මනින් පරීක්ෂා කර බලන්නෙමු.
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                  ඔබගේ නම (Your Name) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="උදා: Kasun Perera"
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                  දුරකථන අංකය හෝ Email <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="උදා: 077 123 4567 හෝ email@example.com"
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                  }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                පණිවිඩයේ වර්ගය (Topic)
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  background: '#ffffff',
                }}
              >
                {MESSAGE_CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}>
                පණිවිඩය / අඩුපාඩුව / යෝජනාව <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <textarea
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="කුමන page එකේද, මොකක්ද සිදු වුණේ හෝ ඔබගේ අදහස සවිස්තරාත්මකව ලියන්න..."
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  lineHeight: 1.6,
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginTop: '4px' }}>
              <button
                type="submit"
                disabled={submitting}
                style={{
                  background: '#059669',
                  color: '#ffffff',
                  border: 'none',
                  padding: '13px 22px',
                  borderRadius: '10px',
                  fontSize: '14.5px',
                  fontWeight: 700,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                }}
              >
                {submitting ? '⏳ යවමින් පවතී...' : '📩 පණිවිඩය යවන්න (Submit)'}
              </button>

              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  textDecoration: 'none',
                  background: '#16a34a',
                  color: '#ffffff',
                  padding: '13px 20px',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                💬 WhatsApp හරහා කෙළින්ම එවන්න (+94 77 150 5481)
              </a>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}