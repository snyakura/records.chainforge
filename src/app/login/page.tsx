'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Shield, Lock, Mail, ArrowLeft, RefreshCw, Terminal, Eye, EyeOff } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/db';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    // If already logged in, redirect directly to dashboard
    const checkSession = () => {
      const session = localStorage.getItem('cf_admin_session');
      if (session) {
        router.push('/dashboard');
      }
    };
    checkSession();
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    // Basic Validation
    if (!email || !password) {
      setErrorMessage('Please fill in all security fields.');
      setIsLoading(false);
      return;
    }

    try {
      if (isSupabaseConfigured && supabase) {
        // Live Supabase Authentication
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          throw new Error(error.message);
        }

        if (data.session) {
          localStorage.setItem('cf_admin_session', JSON.stringify({
            email: data.user.email,
            id: data.user.id,
            mode: 'SUPABASE'
          }));
          
          setSuccessMessage('ACCESS GRANTED. AUTHORIZING GATEWAY...');
          setTimeout(() => {
            router.push('/dashboard');
          }, 1200);
        }
      } else {
        // Local Fallback Sandbox Authentication
        // Matches the .env.example defaults: admin@chainforge.corp / admin123
        const mockAdminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@chainforge.corp';
        const mockAdminPassword = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || 'admin123';

        if (email.trim().toLowerCase() === mockAdminEmail.toLowerCase() && password === mockAdminPassword) {
          localStorage.setItem('cf_admin_session', JSON.stringify({
            email: mockAdminEmail,
            id: 'mock-admin-uuid-11223344',
            mode: 'SANDBOX_MOCK'
          }));

          setSuccessMessage('ACCESS GRANTED (SANDBOX DEPLOYMENT). INITIALIZING SYSTEM...');
          setTimeout(() => {
            router.push('/dashboard');
          }, 1200);
        } else {
          throw new Error('INVALID KEYPHRASE OR CREDENTIAL HASH. ACCESS DENIED.');
        }
      }
    } catch (err) {
      console.error('Login error:', err);
      const errorMsg = err instanceof Error ? err.message : 'Authentication system error.';
      setErrorMessage(errorMsg);
      setIsLoading(false);
    }
  };

  if (!isClient) return null;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative font-sans">
      
      {/* Back button */}
      <Link 
        href="/"
        className="absolute top-6 left-6 text-xs font-mono tracking-widest text-slate-500 hover:text-cyan-400 flex items-center gap-1.5 transition-colors uppercase group"
      >
        <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-0.5 transition-transform" />
        Back to Hub
      </Link>

      <div className="w-full max-w-md">
        {/* Glow decoration */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none z-0" />
        
        {/* Login Card */}
        <div className="glass-panel p-8 rounded-2xl relative border-cyan-500/20 shadow-2xl z-10 transition-colors duration-300">
          
          {/* Card header decorator */}
          <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-cyan-400 rounded-tl-xl" />
          <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-purple-500 rounded-tr-xl" />
          
          <div className="flex flex-col items-center gap-4 text-center mb-8">
            <div className="h-12 w-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shadow-lg shadow-cyan-500/10 text-cyan-400 animate-pulse">
              <Shield className="h-6 w-6" />
            </div>
            
            <div>
              <h2 className="text-2xl font-bold tracking-wider uppercase">Ledger Gatekeeper</h2>
              <p className="text-xs text-slate-500 font-mono uppercase tracking-widest mt-1.5">
                {isSupabaseConfigured ? 'PRODUCTION BACKEND SYNC' : 'SANDBOX SIMULATOR ACTIVATED'}
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            {/* Input Email */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
                ADMIN SECURITY EMAIL
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input 
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@chainforge.corp"
                  className="w-full bg-input border border-border focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 rounded-xl py-3 pl-10 pr-4 text-sm font-sans outline-none transition-all duration-300"
                  id="login-email-input"
                  required
                />
              </div>
            </div>

            {/* Input Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
                SECURITY PASSWORD
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input 
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-input border border-border focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 rounded-xl py-3 pl-10 pr-10 text-sm font-sans outline-none transition-all duration-300"
                  id="login-password-input"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Notification messages */}
            {errorMessage && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-xs font-mono tracking-wide leading-relaxed" id="login-error-msg">
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-lg text-xs font-mono tracking-wide leading-relaxed animate-pulse" id="login-success-msg">
                {successMessage}
              </div>
            )}

            {/* Submit Button */}
            <button 
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 mt-2 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 disabled:from-cyan-950 disabled:to-purple-950 text-white font-mono text-sm tracking-widest uppercase rounded-xl flex items-center justify-center gap-2 group transition-all duration-300 shadow-[0_4px_15px_rgba(6,182,212,0.25)] border border-cyan-400/20"
              id="login-submit-btn"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin text-white" />
                  AUTHENTICATING...
                </>
              ) : (
                <>
                  Enter Corporate Core
                  <Terminal className="h-4 w-4 text-white/70 group-hover:scale-110 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Sandbox Credentials Helper Card */}
          {!isSupabaseConfigured && (
            <div className="mt-6 pt-5 border-t border-border/60 text-left">
              <div className="bg-cyan-950/20 border border-cyan-500/20 rounded-xl p-3.5">
                <span className="font-mono text-[9px] text-cyan-400 block font-bold tracking-widest uppercase mb-1.5">
                  SANDBOX CREDENTIALS
                </span>
                <div className="font-mono text-slate-400 space-y-1 text-[11px] leading-relaxed">
                  <div><span className="text-slate-500">Email:</span> <code className="text-cyan-300">admin@chainforge.corp</code></div>
                  <div><span className="text-slate-500">Pass:</span> <code className="text-cyan-300">admin123</code></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
