'use client';

import React from 'react';
import Header from '@/components/Header';

export default function AboutPage() {
  return (
    <div
      style={{
        background: '#f8fafc',
        minHeight: '100vh',
        paddingBottom: '60px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <Header />

      <main style={{ maxWidth: '920px', margin: '0 auto', padding: '32px 20px' }}>
        {/* Hero Card */}
        <section
          style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            color: '#ffffff',
            borderRadius: '18px',
            padding: '36px 28px',
            marginBottom: '24px',
            boxShadow: '0 10px 25px rgba(15, 23, 42, 0.12)',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              background: 'rgba(16, 185, 129, 0.18)',
              color: '#34d399',
              fontSize: '12px',
              fontWeight: 700,
              padding: '5px 12px',
              borderRadius: '999px',
              marginBottom: '12px',
            }}
          >
            ABOUT HOMERENT.LK
          </span>
          <h1 style={{ margin: '0 0 12px', fontSize: '28px', fontWeight: 800, lineHeight: 1.3 }}>
            ශ්‍රී ලංකාවේ නිවාස සහ දේපළ කුලියට ගැනීමට හා දීමට පහසුම වේදිකාව
          </h1>
          <p style={{ margin: 0, fontSize: '15px', color: '#cbd5e1', lineHeight: 1.7 }}>
            HomeRent.lk යනු කොළඹ, මහනුවර, ගම්පහ, මීගමුව, ගාල්ල ඇතුළු දිවයින පුරා ඇති නිවාස, ඇනෙක්ස්,
            මහල් නිවාස, බෝඩිං කාමර සහ ව්‍යාපාරික ස්ථාන 100% නොමිලේ පළ කිරීමට සහ පහසුවෙන් සොයා ගැනීමට
            නිර්මාණය කළ ශ්‍රී ලාංකික වෙබ් වේදිකාවකි.
          </p>
        </section>

        {/* Key Features Grid */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              padding: '22px',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
            }}
          >
            <div style={{ fontSize: '28px', marginBottom: '8px' }}>🆓</div>
            <h3 style={{ margin: '0 0 6px', fontSize: '16px', color: '#0f172a' }}>
              100% නොමිලේ දැන්වීම්
            </h3>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#475569', lineHeight: 1.6 }}>
              දේපළ හිමිකරුවන්ට සහ නියෝජිතයින්ට කිසිදු ගාස්තුවකින් තොරව තම දැන්වීම් පළ කළ හැකිය.
            </p>
          </div>

          <div
            style={{
              background: '#ffffff',
              padding: '22px',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
            }}
          >
            <div style={{ fontSize: '28px', marginBottom: '8px' }}>🎤</div>
            <h3 style={{ margin: '0 0 6px', fontSize: '16px', color: '#0f172a' }}>
              සිංහල & English Voice-to-Ad
            </h3>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#475569', lineHeight: 1.6 }}>
              ටයිප් නොකර කටහඬින් විස්තර කියා තත්පර කිහිපයකින් දැන්වීම ස්වයංක්‍රීයව පුරවා ගත හැකිය.
            </p>
          </div>

          <div
            style={{
              background: '#ffffff',
              padding: '22px',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
            }}
          >
            <div style={{ fontSize: '28px', marginBottom: '8px' }}>📍</div>
            <h3 style={{ margin: '0 0 6px', fontSize: '16px', color: '#0f172a' }}>
              සිතියම සහ අවට පහසුකම්
            </h3>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#475569', lineHeight: 1.6 }}>
              නිවස පිහිටි ස්ථානය සහ ආසන්න බස් නැවතුම්, පාසල්, සුපිරි වෙළඳසැල් දුර පහසුවෙන් බලාගත හැකිය.
            </p>
          </div>
        </section>

        {/* CTA Section */}
        <section
          style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '26px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div>
            <h2 style={{ margin: '0 0 6px', fontSize: '18px', color: '#0f172a' }}>
              අප හා සම්බන්ධ වීමට හෝ අදහස් දැක්වීමට අවශ්‍යද?
            </h2>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#475569' }}>
              වෙබ් අඩවියේ අඩුපාඩුවක්, යෝජනාවක් හෝ පණිවිඩයක් අප වෙත එවන්න.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <a
              href="/contact"
              style={{
                textDecoration: 'none',
                background: '#059669',
                color: '#ffffff',
                padding: '11px 18px',
                borderRadius: '10px',
                fontSize: '14px',
                fontWeight: 700,
              }}
            >
              ✉️ Contact & Feedback
            </a>
            <a
              href="/post-ad"
              style={{
                textDecoration: 'none',
                background: '#f1f5f9',
                color: '#0f172a',
                border: '1px solid #cbd5e1',
                padding: '11px 18px',
                borderRadius: '10px',
                fontSize: '14px',
                fontWeight: 600,
              }}
            >
              + Post Ad Free
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}