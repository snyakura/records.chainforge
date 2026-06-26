'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Shield, 
  Activity, 
  Terminal, 
  ArrowRight, 
  Layers, 
  Download, 
  Sun, 
  Moon,
  Coins,
  Cpu,
  RefreshCw,
  Wallet
} from 'lucide-react';

export default function LandingPage() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    const savedTheme = localStorage.getItem('cf_theme') as 'dark' | 'light' | null;
    if (savedTheme) {
      setTheme(savedTheme);
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('cf_theme', newTheme);
    
    const html = document.getElementById('root-html');
    if (html) {
      if (newTheme === 'dark') {
        html.classList.add('dark');
        html.classList.remove('light');
      } else {
        html.classList.remove('dark');
        html.classList.add('light');
      }
    }
  };

  if (!isClient) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#030712]">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="h-10 w-10 text-cyan-400 animate-spin" />
          <p className="text-cyan-400 font-mono tracking-widest text-xs">INITIALIZING LEDGER ENGINE...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between font-sans">
      {/* 1. Futuristic Navbar */}
      <header className="border-b border-border glass-panel sticky top-0 z-50 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 border border-cyan-400/30">
              <Terminal className="h-5 w-5 text-white animate-pulse" />
            </div>
            <div>
              <span className="font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-purple-500 text-lg uppercase">
                ChainForge
              </span>
              <span className="ml-1.5 font-mono text-[9px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/60 uppercase tracking-widest hidden sm:inline-block">
                v2.1 CORE
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-4">
            <button 
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-border hover:bg-input hover:text-primary transition-all duration-300 shadow-sm"
              id="theme-toggle-btn"
              title="Toggle system theme"
            >
              {theme === 'dark' ? <Sun className="h-4.5 w-4.5 text-yellow-400" /> : <Moon className="h-4.5 w-4.5 text-slate-700" />}
            </button>
            
            <Link 
              href="/login"
              className="px-4 py-2 text-xs font-mono tracking-widest uppercase rounded-lg border border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10 hover:shadow-[0_0_15px_rgba(0,240,255,0.2)] transition-all duration-300"
              id="nav-login-btn"
            >
              Admin Auth
            </Link>
          </nav>
        </div>
      </header>

      {/* 2. Hero Section */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-20 flex flex-col justify-center gap-16 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Hero Content */}
          <div className="lg:col-span-7 flex flex-col items-start gap-6 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-mono text-xs uppercase tracking-widest animate-pulse">
              <Shield className="h-3.5 w-3.5" /> SECURE ADMINISTRATIVE GATEWAY
            </div>
            
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
              Multi-Asset <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-cyan-300 to-purple-500">
                Internal Ledger
              </span> <br />
              & Liquidity Pool Core
            </h1>
            
            <p className="text-base sm:text-lg text-slate-400 max-w-xl font-normal leading-relaxed">
              Professional, double-entry mathematical ledger engineered for modern financial services managing multi-method asset flows. Experience complete administrative governance with real-time balance calculations, audit logs, and instant Excel closing reports.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto mt-4">
              <Link 
                href="/login"
                className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-mono text-sm tracking-widest uppercase rounded-xl flex items-center justify-center gap-2 group transition-all duration-300 shadow-[0_4px_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)] border border-cyan-400/20"
                id="hero-launch-btn"
              >
                Launch Ledger Engine
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>

          {/* Glowing Isometric Visual Panel */}
          <div className="lg:col-span-5 relative flex justify-center items-center">
            <div className="w-full max-w-[400px] aspect-square rounded-2xl glass-panel relative p-6 border-cyan-500/20 flex flex-col justify-between shadow-2xl">
              {/* Corner Glowing Decors */}
              <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-cyan-400 rounded-tl-xl" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-purple-500 rounded-tr-xl" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-purple-500 rounded-bl-xl" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-cyan-400 rounded-br-xl" />
              
              <div className="flex justify-between items-center border-b border-border pb-4">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-cyan-400 animate-pulse" />
                  <span className="font-mono text-xs text-slate-400 tracking-wider">SYSTEM METRICS</span>
                </div>
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              </div>

              {/* Fake System Diagnostics */}
              <div className="flex-grow flex flex-col justify-center gap-4 py-6 font-mono text-xs">
                <div className="flex justify-between border-b border-border/50 pb-2">
                  <span className="text-slate-500">LEDGER STATUS:</span>
                  <span className="text-emerald-400 font-bold">OPERATIONAL</span>
                </div>
                <div className="flex justify-between border-b border-border/50 pb-2">
                  <span className="text-slate-500">PRIMARY GATEWAYS:</span>
                  <span className="text-cyan-400">5 ACTIVE POOLS</span>
                </div>
                <div className="flex justify-between border-b border-border/50 pb-2">
                  <span className="text-slate-500">DOUBLE ENTRY MATH:</span>
                  <span className="text-purple-400">BALANCED</span>
                </div>
                <div className="flex justify-between pb-1">
                  <span className="text-slate-500">SNAPSHOT SYNC:</span>
                  <span className="text-amber-400">REALTIME</span>
                </div>
              </div>

              <div className="bg-cyan-950/40 border border-cyan-500/20 rounded-lg p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Coins className="h-4 w-4 text-cyan-400" />
                  <span className="font-mono text-[10px] text-cyan-400 tracking-wider">SECURE TRANSACTION PROTOCOL</span>
                </div>
                <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-cyan-400 text-black font-extrabold uppercase">
                  SHA-256
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. The 5 Asset Methods Visual Map */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { name: 'DP2P', desc: 'Peer-to-Peer Pool', glow: 'neon-border-cyan', color: 'text-cyan-400' },
            { name: 'USDT/CRYPTO', desc: 'Liquid Digital Asset', glow: 'neon-border-purple', color: 'text-purple-400' },
            { name: 'ECOCASH', desc: 'Mobile Cash Network', glow: 'border-emerald-500/50 shadow-emerald-500/10 shadow-lg', color: 'text-emerald-400' },
            { name: 'INNBUCKS', desc: 'Local Retail Voucher', glow: 'border-amber-500/50 shadow-amber-500/10 shadow-lg', color: 'text-amber-400' },
            { name: 'CASH', desc: 'Physical Vault Holdings', glow: 'border-rose-500/50 shadow-rose-500/10 shadow-lg', color: 'text-rose-400' }
          ].map((m, idx) => (
            <div 
              key={idx} 
              className={`p-5 rounded-xl glass-panel relative flex flex-col justify-between items-start text-left min-h-[120px] transition-all duration-300 hover:-translate-y-1 ${m.glow}`}
            >
              <Wallet className={`h-6 w-6 ${m.color} mb-4`} />
              <div>
                <h4 className="font-bold text-sm tracking-wider">{m.name}</h4>
                <p className="text-[10px] text-slate-500 mt-1">{m.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* 4. Core Features Info Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 rounded-xl glass-panel text-left flex flex-col gap-3">
            <div className="h-10 w-10 rounded-lg bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20 text-cyan-400">
              <Cpu className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-lg">Auto Double-Entry Math</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every operation strictly maps one wallet going up (Credit) and one wallet going down (Debit). Eliminate arithmetic discrepancies automatically.
            </p>
          </div>

          <div className="p-6 rounded-xl glass-panel text-left flex flex-col gap-3">
            <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center border border-purple-500/20 text-purple-400">
              <Layers className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-lg">Manual Closing Snapshots</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Record historical balances for precise end-of-day daily closures. Store snaps at 23:59 directly or manually trigger them with one click.
            </p>
          </div>

          <div className="p-6 rounded-xl glass-panel text-left flex flex-col gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 text-emerald-400">
              <Download className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-lg">Instant Excel Exports</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Generate fully formatted, clean, and styled Microsoft Excel accounting worksheets instantly for manual audit matching and executive presentations.
            </p>
          </div>
        </div>
      </main>

      {/* 5. Footer */}
      <footer className="border-t border-border py-6 glass-panel transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500 font-mono">
            &copy; 2026 CHAINFORGE SYSTEMS INC. ALL RIGHTS RESERVED.
          </p>
          <div className="flex gap-6">
            <span className="text-xs text-slate-500 font-mono flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-cyan-500" /> Administrative Custody Enabled
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
