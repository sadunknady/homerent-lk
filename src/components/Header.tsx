'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface HeaderProps {
  user?: any;
  myAdsCount?: number;
  onSignOut?: () => void;
}

export default function Header({ user: propUser, onSignOut }: HeaderProps) {
  const [currentUser, setCurrentUser] = useState<any>(propUser || null);
  const [agentInfo, setAgentInfo] = useState<any>(null);
  const [pendingCount, setPendingCount] = useState<number>(0);

  const fetchUserData = async (activeUser: any) => {
    if (!activeUser?.email) {
      setAgentInfo(null);
      setPendingCount(0);
      return;
    }

    // 1. Pending Ads ගණන ලබාගැනීම
    const { count, error } = await supabase
      .from('properties')
      .select('*', { count: 'exact', head: true })
      .eq('user_email', activeUser.email)
      .eq('status', 'pending');

    setPendingCount(!error && count !== null ? count : 0);

    // 2. Agent කෙනෙක්දැයි පරීක්ෂා කිරීම
    const { data: agentData } = await supabase
      .from('agents')
      .select('*')
      .eq('email', activeUser.email)
      .single();

    setAgentInfo(agentData || null);
  };

  useEffect(() => {
    const initUser = async () => {
      if (propUser) {
        setCurrentUser(propUser);
        fetchUserData(propUser);
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();
      const activeUser = session?.user || null;
      setCurrentUser(activeUser);
      fetchUserData(activeUser);
    };

    initUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const activeUser = session?.user || null;
      setCurrentUser(activeUser);
      fetchUserData(activeUser);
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
      setAgentInfo(null);
      setPendingCount(0);
      window.location.href = '/';
    }
  };

  // පෙන්විය යුතු නම සකස් කිරීම
  const displayName = agentInfo?.full_name
    ? agentInfo.full_name.split(' ')[0]
    : currentUser?.user_metadata?.full_name?.split(' ')[0] ||
      currentUser?.email?.split('@')[0] ||
      'User';

  return (
    <header
      className="site-header"
      style={{
        background: '#0f172a',
        borderBottom: 'none',
        position: 'relative',
        padding: '14px 24px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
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
          gap: '16px',
        }}
      >
        {/* Logo */}
        <a
          href="/"
          style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none', zIndex: 10 }}
        >
          <img
            src="/logo.png"
            alt="HomeRent.lk"
            className="custom-logo-img"
            style={{ height: '60px', width: 'auto', objectFit: 'contain' }}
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
              fontSize: '25px',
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
              fontSize: '13px',
              fontWeight: 500,
              color: '#10b981',
            }}
          >
            Find Your Perfect Home in Sri Lanka
          </p>
        </div>

        {/* Right Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', zIndex: 10, flexWrap: 'wrap' }}>
          {currentUser ? (
            <>
              {/* User / Agent Status Pill */}
              {agentInfo?.status === 'approved' ? (
                <a
                  href="/agent-register"
                  title="Verified Partner Agent Profile"
                  style={{
                    textDecoration: 'none',
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: '#34d399',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    padding: '7px 12px',
                    borderRadius: '999px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>✅ Agent: {displayName}</span>
                </a>
              ) : agentInfo?.status === 'pending' ? (
                <a
                  href="/agent-register"
                  style={{
                    textDecoration: 'none',
                    background: 'rgba(245, 158, 11, 0.15)',
                    color: '#fbbf24',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                    padding: '7px 12px',
                    borderRadius: '999px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                  }}
                >
                  ⏳ {displayName} (Agent Pending)
                </a>
              ) : (
                <a
                  href="/agent-register"
                  title="Register as a Partner Agent"
                  style={{
                    textDecoration: 'none',
                    background: '#1e293b',
                    color: '#e2e8f0',
                    border: '1px solid #334155',
                    padding: '7px 12px',
                    borderRadius: '999px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                  }}
                >
                  👤 {displayName}
                </a>
              )}

              {/* My Ads Button */}
              <a
                href="/my-ads"
                style={{
                  textDecoration: 'none',
                  background: '#1e293b',
                  color: '#60a5fa',
                  border: '1px solid #334155',
                  padding: '8px 13px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                📋 My Ads
                {pendingCount > 0 && (
                  <span
                    style={{
                      background: '#ef4444',
                      color: '#ffffff',
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: '999px',
                    }}
                  >
                    {pendingCount}
                  </span>
                )}
              </a>

              {/* Sign Out Button */}
              <button
                onClick={handleSignOut}
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  color: '#f8fafc',
                  border: '1px solid rgba(255,255,255,0.2)',
                  padding: '8px 13px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <a
                href="/agent-register"
                style={{
                  textDecoration: 'none',
                  background: '#1e293b',
                  color: '#34d399',
                  border: '1px solid #334155',
                  padding: '8px 13px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                🤝 Partner Agents
              </a>

              <a
                href="/signin"
                style={{
                  textDecoration: 'none',
                  background: '#ffffff',
                  color: '#0f172a',
                  padding: '8px 15px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                Sign In
              </a>
            </>
          )}

          {/* Post Ad Free CTA */}
          <a
            href={currentUser ? '/post-ad' : '/signin'}
            style={{
              textDecoration: 'none',
              background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
              color: '#ffffff',
              padding: '9px 16px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 700,
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
            }}
          >
            + Post Ad Free
          </a>
        </div>
      </div>

      {/* Bottom Gradient Accent Line */}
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