'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface HeaderProps {
  user?: any;
  myAdsCount?: number;
  onSignOut?: () => void;
}

export default function Header({ user: propUser, myAdsCount = 0, onSignOut }: HeaderProps) {
  const [currentUser, setCurrentUser] = useState<any>(propUser || null);

  useEffect(() => {
    if (propUser) {
      setCurrentUser(propUser);
      return;
    }

    // Supabase හරහා දැනට Sign in වී ඇති User ව ස්වයංක්‍රීයව පරීක්ෂා කිරීම
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setCurrentUser(session?.user || null);
    };

    checkUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user || null);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [propUser]);

  const handleSignOut = async () => {
    if (onSignOut) {
      onSignOut();
    } else {
      await supabase.auth.signOut();
      setCurrentUser(null);
      window.location.href = '/';
    }
  };

  return (
    <header
      className="site-header"
      style={{
        background: '#0f172a',
        borderBottom: 'none',
        position: 'relative',
        padding: '16px 24px',
      }}
    >
      <div
        className="header-container"
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Logo */}
        <a
          href="/"
          style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none' }}
        >
          <img
            src="/logo.png"
            alt="HomeRent.lk"
            className="custom-logo-img"
            style={{ height: '65px', width: 'auto', objectFit: 'contain' }}
          />
        </a>

        {/* Center Title */}
        <div
          className="header-center-brand"
          style={{
            textAlign: 'center',
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: '26px',
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '-0.5px',
            }}
          >
            HomeRent.lk
          </h1>
          <p
            style={{
              margin: '2px 0 0 0',
              fontSize: '13.5px',
              fontWeight: 500,
              color: '#10b981',
            }}
          >
            Find Your Perfect Home in Sri Lanka
          </p>
        </div>

        {/* Right Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', zIndex: 10 }}>
          {currentUser ? (
            <>
              <a
                href="/my-ads"
                style={{
                  textDecoration: 'none',
                  background: '#1e293b',
                  color: '#60a5fa',
                  border: '1px solid #334155',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                📋 My Ads
                {myAdsCount > 0 && (
                  <span
                    style={{
                      background: '#ef4444',
                      color: '#ffffff',
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: '999px',
                    }}
                  >
                    {myAdsCount}
                  </span>
                )}
              </a>

              <button
                onClick={handleSignOut}
                style={{
                  background: '#ffffff',
                  color: '#0f172a',
                  border: 'none',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Sign Out
              </button>
            </>
          ) : (
            <a
              href="/signin"
              style={{
                textDecoration: 'none',
                background: '#ffffff',
                color: '#0f172a',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '13.5px',
                fontWeight: 600,
              }}
            >
              Sign In
            </a>
          )}

          {/* User Sign in වී ඇත්නම් /post-ad වෙතද, නැත්නම් /signin වෙතද යොමු කරයි */}
          <a
            href={currentUser ? '/post-ad' : '/signin'}
            style={{
              textDecoration: 'none',
              background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
              color: '#ffffff',
              padding: '9px 18px',
              borderRadius: '8px',
              fontSize: '13.5px',
              fontWeight: 700,
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
            }}
          >
            + Post Ad Free
          </a>
        </div>
      </div>

      {/* Gradient Line */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '3.5px',
          background: 'linear-gradient(90deg, #10b981 0%, #3b82f6 50%, #8b5cf6 100%)',
        }}
      />
    </header>
  );
}
