'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Shield, 
  Terminal, 
  Sun, 
  Moon, 
  LogOut, 
  TrendingUp, 
  ArrowLeft, 
  Calendar, 
  RefreshCw,
  LayoutDashboard,
  Coins,
  AlertCircle
} from 'lucide-react';
import { db, DailyClosingBalance } from '@/lib/db';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend, 
  BarChart, 
  Bar 
} from 'recharts';

export default function AnalyticsPage() {
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);
  const [adminUser, setAdminUser] = useState<{ email: string; id: string; mode: string } | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Core Closings Data
  const [closings, setClosings] = useState<DailyClosingBalance[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Search/Filters
  const [searchDate, setSearchDate] = useState('');

  // 1. Session and Theme Guard
  useEffect(() => {
    setIsClient(true);
    
    // Auth guard
    const session = localStorage.getItem('cf_admin_session');
    if (!session) {
      router.push('/login');
      return;
    }
    setAdminUser(JSON.parse(session));

    // Theme check
    const savedTheme = localStorage.getItem('cf_theme') as 'dark' | 'light' | null;
    if (savedTheme) {
      setTheme(savedTheme);
    }
  }, [router]);

  // 2. Fetch Closing Data
  const fetchClosings = async () => {
    try {
      setIsLoading(true);
      const data = await db.getDailyClosingBalances();
      setClosings(data);
    } catch (err) {
      console.error('Error fetching closing snapshots:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isClient && adminUser) {
      fetchClosings();
    }
  }, [isClient, adminUser]);

  // 3. Theme toggler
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

  const handleLogout = () => {
    localStorage.removeItem('cf_admin_session');
    router.push('/');
  };

  // Filter closings by search term
  const filteredClosings = closings.filter(c => 
    c.snapshot_date.includes(searchDate)
  );

  // Format historical trend data for Recharts area graph (ascending order)
  const chartData = [...closings]
    .sort((a, b) => new Date(a.snapshot_date).getTime() - new Date(b.snapshot_date).getTime())
    .map(c => ({
      date: c.snapshot_date,
      DP2P: Number(c.dp2p_close),
      Crypto: Number(c.crypto_close),
      Ecocash: Number(c.ecocash_close),
      Innbucks: Number(c.innbucks_close),
      Cash: Number(c.cash_close),
      Total: Number((c.dp2p_close + c.crypto_close + c.ecocash_close + c.innbucks_close + c.cash_close).toFixed(2))
    }));

  // Get most recent snapshot values to render allocation chart
  const recentSnapshot = closings[0];
  const allocationData = recentSnapshot ? [
    { name: 'DP2P', Balance: Number(recentSnapshot.dp2p_close), color: '#00f0ff' },
    { name: 'USDT/Crypto', Balance: Number(recentSnapshot.crypto_close), color: '#bd00ff' },
    { name: 'Ecocash', Balance: Number(recentSnapshot.ecocash_close), color: '#39ff14' },
    { name: 'Innbucks', Balance: Number(recentSnapshot.innbucks_close), color: '#ff9000' },
    { name: 'Cash', Balance: Number(recentSnapshot.cash_close), color: '#ff3131' }
  ] : [];

  if (!isClient || !adminUser) return null;

  return (
    <div className="min-h-screen flex flex-col font-sans">
      
      {/* 1. Header */}
      <header className="border-b border-border glass-panel sticky top-0 z-50 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="h-9 w-9 rounded-lg bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center border border-cyan-400/20">
              <Terminal className="h-5 w-5 text-white" />
            </Link>
            <div>
              <span className="font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 text-base uppercase">
                ChainForge Analytics
              </span>
              <span className="ml-2 font-mono text-[9px] px-1.5 py-0.5 rounded bg-purple-950 text-purple-400 border border-purple-800/60 tracking-widest uppercase">
                Vault Snapshots
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link 
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-mono tracking-wider text-slate-400 hover:text-cyan-400 transition-colors uppercase"
            >
              <LayoutDashboard className="h-3.5 w-3.5" /> Core Ledger Panel
            </Link>

            <button 
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-border hover:bg-input hover:text-primary transition-all duration-300 shadow-sm"
              title="Toggle system theme"
            >
              {theme === 'dark' ? <Sun className="h-4.5 w-4.5 text-yellow-400" /> : <Moon className="h-4.5 w-4.5 text-slate-700" />}
            </button>

            <div className="h-6 w-px bg-border hidden sm:block" />

            <button 
              onClick={handleLogout}
              className="p-2 rounded-lg border border-red-500/25 bg-red-500/5 hover:bg-red-500/10 text-red-400 hover:text-red-300 transition-all duration-300 flex items-center justify-center gap-1.5"
            >
              <LogOut className="h-4 w-4" />
              <span className="text-[10px] font-mono tracking-widest uppercase hidden lg:inline">SecLogout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8 relative z-10">
        
        {/* Navigation Breadcrumb */}
        <div className="text-left">
          <Link 
            href="/dashboard"
            className="text-xs font-mono tracking-widest text-slate-500 hover:text-cyan-400 flex items-center gap-1.5 transition-colors uppercase group"
          >
            <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-0.5 transition-transform" />
            Back to core dashboard
          </Link>
        </div>

        {isLoading ? (
          <div className="h-96 rounded-2xl glass-panel border-border flex flex-col items-center justify-center gap-4">
            <RefreshCw className="h-10 w-10 text-cyan-400 animate-spin" />
            <p className="font-mono text-xs text-slate-500 uppercase tracking-widest">Compiling historical snapshot aggregates...</p>
          </div>
        ) : closings.length === 0 ? (
          <div className="h-96 rounded-2xl glass-panel border-border flex flex-col items-center justify-center gap-4 text-center p-6 text-slate-500">
            <Calendar className="h-12 w-12 text-slate-600 animate-pulse" />
            <div className="space-y-1">
              <h3 className="font-bold text-lg text-slate-300 uppercase font-mono tracking-wider">No closing snapshots registered</h3>
              <p className="text-xs max-w-sm leading-relaxed">
                Daily snapshots compile running wallet balances under a secure calendar timestamp. Head back to the dashboard and trigger your first manual Daily Close!
              </p>
            </div>
            <Link 
              href="/dashboard"
              className="mt-2 px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs uppercase tracking-widest rounded-xl transition-all"
            >
              Go to Dashboard
            </Link>
          </div>
        ) : (
          <>
            {/* 2. Charts Section */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Historical Trend Area Chart (Col-span 8) */}
              <div className="lg:col-span-8 rounded-2xl glass-panel relative border-cyan-500/10 p-6 flex flex-col gap-6 text-left shadow-2xl">
                <div>
                  <h3 className="text-base font-bold tracking-wide uppercase flex items-center gap-2">
                    <TrendingUp className="h-4.5 w-4.5 text-cyan-400" />
                    Historical Liquidity Growth Matrix
                  </h3>
                  <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mt-1">
                    Multi-method asset trends mapped across captured daily closes
                  </p>
                </div>

                <div className="h-72 w-full font-mono text-[10px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={chartData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#00f0ff" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="#00f0ff" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.5} />
                      <XAxis dataKey="date" stroke="#6b7280" />
                      <YAxis stroke="#6b7280" />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#0b0f19', 
                          borderColor: 'rgba(255,255,255,0.08)',
                          borderRadius: '8px',
                          color: '#f9fafb',
                          fontFamily: 'Space Mono'
                        }} 
                      />
                      <Legend />
                      <Area type="monotone" dataKey="Total" stroke="#00f0ff" strokeWidth={2} fillOpacity={1} fill="url(#colorTotal)" name="Net Liquidity" />
                      <Area type="monotone" dataKey="DP2P" stroke="#06b6d4" fillOpacity={0} name="DP2P" />
                      <Area type="monotone" dataKey="Crypto" stroke="#a855f7" fillOpacity={0} name="Crypto" />
                      <Area type="monotone" dataKey="Cash" stroke="#f43f5e" fillOpacity={0} name="Physical Cash" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Current Ratio Bar Chart (Col-span 4) */}
              <div className="lg:col-span-4 rounded-2xl glass-panel relative border-purple-500/10 p-6 flex flex-col gap-6 text-left shadow-2xl">
                <div>
                  <h3 className="text-base font-bold tracking-wide uppercase flex items-center gap-2">
                    <Coins className="h-4.5 w-4.5 text-purple-400" />
                    Liquidity Distribution Ratio
                  </h3>
                  <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mt-1">
                    Pool balances breakdown from the most recent closing snap
                  </p>
                </div>

                <div className="h-72 w-full font-mono text-[10px] flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={allocationData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      layout="vertical"
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
                      <XAxis type="number" stroke="#6b7280" />
                      <YAxis dataKey="name" type="category" stroke="#6b7280" width={75} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#0b0f19', 
                          borderColor: 'rgba(255,255,255,0.08)',
                          borderRadius: '8px',
                          color: '#f9fafb',
                          fontFamily: 'Space Mono'
                        }}
                      />
                      <Bar dataKey="Balance" fill="#8b5cf6" radius={[0, 4, 4, 0]}>
                        {allocationData.map((entry, index) => (
                          <span key={`cell-${index}`} style={{ fill: entry.color }} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            {/* 3. Snapshot Registry Data Grid */}
            <section className="rounded-2xl glass-panel relative border-border p-6 flex flex-col gap-6 text-left shadow-2xl">
              
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h3 className="text-lg font-bold tracking-wide uppercase flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-cyan-400" />
                    Historical Closing registry
                  </h3>
                  <p className="text-xs text-slate-500 font-mono uppercase tracking-widest mt-1">
                    Registry of all captured daily closing snap balance values
                  </p>
                </div>

                {/* Calendar Date filter */}
                <div className="flex items-center gap-2 p-2 bg-input rounded-xl border border-border/80 self-start md:self-auto">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest ml-1">
                    Locate Snapshot:
                  </span>
                  <input
                    type="text"
                    value={searchDate}
                    onChange={(e) => setSearchDate(e.target.value)}
                    placeholder="YYYY-MM-DD"
                    className="bg-background border border-border rounded-lg py-1 px-3 text-xs font-mono outline-none text-cyan-400 w-32"
                  />
                </div>
              </div>

              {/* Data Table */}
              <div className="overflow-x-auto w-full border border-border rounded-xl">
                {filteredClosings.length === 0 ? (
                  <div className="py-12 flex flex-col items-center justify-center bg-input text-slate-500 gap-2">
                    <AlertCircle className="h-8 w-8 text-slate-600" />
                    <p className="font-mono text-xs uppercase tracking-widest">No closing snaps match your search date.</p>
                  </div>
                ) : (
                  <table className="w-full text-left font-sans text-xs border-collapse">
                    <thead>
                      <tr className="bg-input border-b border-border text-[9px] font-mono tracking-widest text-slate-400 uppercase">
                        <th className="py-3 px-4 font-bold">Snapshot Date</th>
                        <th className="py-3 px-4 font-bold text-right">DP2P Close</th>
                        <th className="py-3 px-4 font-bold text-right">Crypto Close</th>
                        <th className="py-3 px-4 font-bold text-right">Ecocash Close</th>
                        <th className="py-3 px-4 font-bold text-right">Innbucks Close</th>
                        <th className="py-3 px-4 font-bold text-right">Cash Close</th>
                        <th className="py-3 px-4 font-bold text-right">Snapshot Net Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {filteredClosings.map((c) => {
                        const totalClose = c.dp2p_close + c.crypto_close + c.ecocash_close + c.innbucks_close + c.cash_close;
                        return (
                          <tr 
                            key={c.id} 
                            className="hover:bg-white/[0.02] transition-colors duration-200 border-b border-border/40 font-sans"
                          >
                            <td className="py-3 px-4 font-mono font-bold text-cyan-400 whitespace-nowrap">
                              {c.snapshot_date}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-medium text-slate-200">
                              ${c.dp2p_close.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-medium text-slate-200">
                              ${c.crypto_close.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-medium text-slate-200">
                              ${c.ecocash_close.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-medium text-slate-200">
                              ${c.innbucks_close.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-medium text-slate-200">
                              ${c.cash_close.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                              ${totalClose.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-4 mt-12 glass-panel transition-colors duration-300 text-xs font-mono text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; 2026 CHAINFORGE SYSTEMS INC. ACCOUNTING ANALYTICS CORE.</span>
          <span className="flex items-center gap-1"><Shield className="h-3.5 w-3.5 text-cyan-400" /> SECURE AUDIT INTERFACE</span>
        </div>
      </footer>
    </div>
  );
}
