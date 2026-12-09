import React from 'react';

export default function Footer() {
  return (
    <footer
      style={{
        background: '#0f172a',
        color: '#cbd5e1',
        borderTop: '3px solid #10b981',
        marginTop: '48px',
        padding: '32px 20px 28px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '24px',
          paddingBottom: '24px',
          borderBottom: '1px solid #1e293b',
        }}
      >
        {/* Brand Info */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <img
              src="/logo.png"
              alt="HomeRent.lk"
              style={{ height: '42px', width: 'auto', objectFit: 'contain' }}
            />
            <span style={{ fontSize: '20px', fontWeight: 800, color: '#ffffff' }}>
              HomeRent.lk
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
            ශ්‍රී ලංකාව පුරා නිවාස, ඇනෙක්ස්, මහල් නිවාස සහ බෝඩිං කුලියට ගැනීමට සහ 100% නොමිලේ
            දැන්වීම් පළ කිරීමට ඇති පහසුම වේදිකාව.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h4 style={{ margin: '0 0 12px', fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>
            Quick Links
          </h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '8px', fontSize: '13.5px' }}>
            <li>
              <a href="/" style={{ color: '#cbd5e1', textDecoration: 'none' }}>
                🏠 මුල් පිටුව (Home)
              </a>
            </li>
            <li>
              <a href="/post-ad" style={{ color: '#34d399', fontWeight: 600, textDecoration: 'none' }}>
                ➕ නොමිලේ දැන්වීමක් දාන්න (+ Post Ad Free)
              </a>
            </li>
            <li>
              <a href="/agent-register" style={{ color: '#cbd5e1', textDecoration: 'none' }}>
                🤝 Partner Agents
              </a>
            </li>
            <li>
              <a href="/about" style={{ color: '#cbd5e1', textDecoration: 'none' }}>
                ℹ️ අප ගැන (About Us)
              </a>
            </li>
          </ul>
        </div>

        {/* Support & Feedback */}
        <div>
          <h4 style={{ margin: '0 0 12px', fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>
            උදව් සහ අදහස් (Support & Feedback)
          </h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '10px', fontSize: '13.5px' }}>
            <li>
              <a href="/contact" style={{ color: '#cbd5e1', textDecoration: 'none' }}>
                ✉️ අප හා සම්බන්ධ වන්න (Contact Us)
              </a>
            </li>
            <li>
              <a
                href="/contact"
                style={{
                  display: 'inline-block',
                  background: '#1e293b',
                  color: '#fbbf24',
                  border: '1px solid #334155',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                🐛 අඩුපාඩුවක් හෝ අදහසක් එවන්න
              </a>
            </li>
            <li>
              <a
                href="https://wa.me/94771505481"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#34d399', textDecoration: 'none', fontWeight: 600 }}
              >
                💬 WhatsApp: +94 77 150 5481
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Copyright */}
      <div
        style={{
          maxWidth: '1200px',
          margin: '18px auto 0',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          fontSize: '12.5px',
          color: '#64748b',
        }}
      >
        <span>© {new Date().getFullYear()} HomeRent.lk — All Rights Reserved.</span>
        <span>Made for Sri Lanka 🇱🇰</span>
      </div>
    </footer>
  );
}