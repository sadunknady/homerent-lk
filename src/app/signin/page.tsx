'use client';
import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function SignInPage() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  // Google Sign-In Function
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setMessage(null);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });

      if (error) throw error;
    } catch (err: any) {
      setMessage({
        text: err.message || 'Google Sign-In failed. Please try again.',
        isError: true,
      });
      setLoading(false);
    }
  };

  // Email & Password Sign-In / Sign-Up Function
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        });

        if (error) throw error;

        setMessage({
          text: 'Account created successfully! You can now sign in.',
          isError: false,
        });
        setIsSignUp(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        setMessage({
          text: 'Signed in successfully! Redirecting to home...',
          isError: false,
        });

        setTimeout(() => {
          window.location.href = '/';
        }, 1000);
      }
    } catch (err: any) {
      setMessage({
        text: err.message || 'Authentication failed. Please check your details.',
        isError: true,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <header className="site-header">
        <div className="header-container">
          <a href="/" className="logo-area" style={{ textDecoration: 'none' }}>
            <div className="logo-box">L</div>
            <div className="logo-text">
              Lanka<span>Rent</span>
            </div>
          </a>

          <div className="header-actions">
            <a href="/" className="btn-cancel">← Back to Home</a>
          </div>
        </div>
      </header>

      {/* Auth Form Section */}
      <div className="auth-page-wrapper">
        <div className="auth-card">
          <div className="auth-header">
            <h1>{isSignUp ? 'Create an Account' : 'Welcome Back'}</h1>
            <p>
              {isSignUp
                ? 'Join homerent.lk to post and manage your property ads.'
                : 'Sign in to manage your saved homes and listings.'}
            </p>
          </div>

          {/* Sign In / Register Switch Tabs */}
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab-btn ${!isSignUp ? 'active' : ''}`}
              onClick={() => { setIsSignUp(false); setMessage(null); }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab-btn ${isSignUp ? 'active' : ''}`}
              onClick={() => { setIsSignUp(true); setMessage(null); }}
            >
              Create Account
            </button>
          </div>

          {/* Google Sign In Button */}
          <button
            type="button"
            className="btn-google-auth"
            onClick={handleGoogleSignIn}
            disabled={loading}
          >
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"/>
              <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.7-.2-2.5H12v4.8h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"/>
              <path fill="#FBBC05" d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.6 7.4C.6 9.4 0 11.6 0 14s.6 4.6 1.6 6.6l3.7-2.8z"/>
              <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z"/>
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="auth-divider">
            <span>OR WITH EMAIL</span>
          </div>

          {message && (
            <div style={{
              background: message.isError ? '#fef2f2' : '#ecfdf5',
              border: `1px solid ${message.isError ? '#ef4444' : '#059669'}`,
              color: message.isError ? '#b91c1c' : '#065f46',
              padding: '12px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 500,
              marginBottom: '16px',
              textAlign: 'center',
            }}>
              {message.text}
            </div>
          )}

          {/* Email & Password Form */}
          <form onSubmit={handleSubmit}>
            {isSignUp && (
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., Sadun Kumara"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password *</label>
              <input
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            {!isSignUp && (
              <div style={{ textAlign: 'right', marginBottom: '14px' }}>
                <a href="#" style={{ fontSize: '13px', color: 'var(--primary-color)', textDecoration: 'none', fontWeight: 500 }}>
                  Forgot password?
                </a>
              </div>
            )}

            <button type="submit" className="btn-auth-submit" disabled={loading}>
              {loading ? 'Please wait...' : isSignUp ? 'Create Free Account' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}