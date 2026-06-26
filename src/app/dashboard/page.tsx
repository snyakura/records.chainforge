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
  Wallet, 
  ArrowRight, 
  TrendingUp, 
  Coins, 
  ArrowRightLeft, 
  Search, 
  Plus, 
  Calendar,
  AlertCircle,
  FileSpreadsheet,
  CheckCircle,
  HelpCircle,
  RefreshCw
} from 'lucide-react';
import { db, PaymentMethod, TransactionType, Transaction, WalletBalance, DailyClosingBalance } from '@/lib/db';
import * as XLSX from 'xlsx';

export default function DashboardPage() {
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);
  const [adminUser, setAdminUser] = useState<{ email: string; id: string; mode: string } | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Core Data States
  const [balances, setBalances] = useState<WalletBalance[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [closings, setClosings] = useState<DailyClosingBalance[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Transaction Form States
  const [txType, setTxType] = useState<TransactionType>('DEPOSIT');
  const [customerName, setCustomerName] = useState('');
  const [creditMethod, setCreditMethod] = useState<PaymentMethod>('CASH');
  const [debitMethod, setDebitMethod] = useState<PaymentMethod>('DP2P');
  const [customerAmount, setCustomerAmount] = useState<string>('');
  const [feePercent, setFeePercent] = useState<string>('10');
  const [feeCalcMode, setFeeCalcMode] = useState<'INCLUSIVE' | 'EXCLUSIVE'>('EXCLUSIVE');
  const [notes, setNotes] = useState('');
  const [txError, setTxError] = useState('');
  const [txSuccess, setTxSuccess] = useState('');
  const [isSubmittingTx, setIsSubmittingTx] = useState(false);

  // Calculated Double-Entry preview variables
  const [calcCreditAmt, setCalcCreditAmt] = useState(0);
  const [calcDebitAmt, setCalcDebitAmt] = useState(0);
  const [calcFeeAmt, setCalcFeeAmt] = useState(0);

  // Admin Balance Adjustment States
  const [adjustMethod, setAdjustMethod] = useState<PaymentMethod>('CASH');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustNotes, setAdjustNotes] = useState('');
  const [adjError, setAdjError] = useState('');
  const [adjSuccess, setAdjSuccess] = useState('');
  const [isSubmittingAdj, setIsSubmittingAdj] = useState(false);

  // Daily Close Snapshot States
  const [snapshotDate, setSnapshotDate] = useState(() => {
    // Default to today
    const d = new Date();
    return d.toISOString().split('T')[0];
  });
  const [snapError, setSnapError] = useState('');
  const [snapSuccess, setSnapSuccess] = useState('');
  const [isSubmittingSnap, setIsSubmittingSnap] = useState(false);

  // Clear All Data States
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [clearError, setClearError] = useState('');

  // Log Filtering States
  const [filterType, setFilterType] = useState<TransactionType | 'ALL'>('ALL');
  const [filterMethod, setFilterMethod] = useState<PaymentMethod | 'ALL'>('ALL');
  const [searchCustomer, setSearchCustomer] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // 1. Session and Theme Check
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

  // 2. Fetch Data Core
  const fetchData = async () => {
    try {
      setIsLoadingData(true);
      const [b, t, c] = await Promise.all([
        db.getWalletBalances(),
        db.getTransactions({
          type: filterType,
          method: filterMethod,
          customerName: searchCustomer,
          startDate: filterStartDate,
          endDate: filterEndDate
        }),
        db.getDailyClosingBalances()
      ]);
      setBalances(b);
      setTransactions(t);
      setClosings(c);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    if (isClient && adminUser) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isClient, adminUser, filterType, filterMethod, searchCustomer, filterStartDate, filterEndDate]);

  // 3. Dynamic Fee Calculations
  useEffect(() => {
    const amt = parseFloat(customerAmount) || 0;
    const pct = parseFloat(feePercent) || 0;

    if (txType === 'INTERNAL_TRANSFER') {
      // Rebalancing: no fees, debit equals credit
      setCalcCreditAmt(amt);
      setCalcDebitAmt(amt);
      setCalcFeeAmt(0);
      return;
    }

    if (feeCalcMode === 'EXCLUSIVE') {
      // Exclusive mode: Customer brings base deposit + fee extra
      // E.g., customer wants to deposit $10, pays 10% fee ($1), total they bring is $11.
      // So Credit = $11 (Our pool receives CASH), Debit = $10 (Our pool transfers DP2P out), Fee = $1
      const fee = Number((amt * (pct / 100)).toFixed(2));
      const credit = Number((amt + fee).toFixed(2));
      const debit = amt;

      setCalcCreditAmt(credit);
      setCalcDebitAmt(debit);
      setCalcFeeAmt(fee);
    } else {
      // Inclusive mode: Fee is deducted from whatever customer pays.
      // E.g., customer hands us $11, fee is 10%, we calculate deposit = $11 / 1.1 = $10, Fee = $1
      // Or simply fee is deducted directly from amount: $100 customer amount -> fee = $10, deposit = $90.
      // If customer gives $100, they get $90 deposit and we keep $10 fee.
      const fee = Number((amt * (pct / 100)).toFixed(2));
      const credit = amt;
      const debit = Number((amt - fee).toFixed(2));

      setCalcCreditAmt(credit);
      setCalcDebitAmt(debit);
      setCalcFeeAmt(fee);
    }
  }, [customerAmount, feePercent, feeCalcMode, txType]);

  // Automatically adjust source/destination options based on type
  useEffect(() => {
    if (txType === 'DEPOSIT') {
      // Customer hands us physical asset or Ecocash, we credit our CASH/Ecocash, and debit DP2P to platform
      setCreditMethod('CASH');
      setDebitMethod('DP2P');
    } else if (txType === 'WITHDRAWAL') {
      // Customer hands us Crypto/DP2P, we credit our Crypto/DP2P, and debit CASH/Ecocash/Innbucks to customer
      setCreditMethod('USDT_CRYPTO');
      setDebitMethod('CASH');
    } else {
      // Internal transfer: rebalance wallets
      setCreditMethod('CASH');
      setDebitMethod('USDT_CRYPTO');
    }
  }, [txType]);

  // 4. Toggle Theme Handler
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

  // 5. Logout Handler
  const handleLogout = () => {
    localStorage.removeItem('cf_admin_session');
    router.push('/');
  };

  // 6. Double-Entry Transaction Submission
  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setTxError('');
    setTxSuccess('');

    const amt = parseFloat(customerAmount) || 0;
    if (amt <= 0) {
      setTxError('Transaction amount must be strictly greater than $0.00');
      return;
    }

    if (creditMethod === debitMethod && txType !== 'INTERNAL_TRANSFER') {
      setTxError('Double entry violation: Inflow and Outflow methods cannot be identical.');
      return;
    }

    if (!customerName.trim()) {
      setTxError('Customer Identifier / Details are required.');
      return;
    }

    setIsSubmittingTx(true);

    try {
      await db.createTransaction({
        type: txType,
        customer_name: customerName.trim(),
        credit_method: creditMethod,
        credit_amount: calcCreditAmt,
        debit_method: debitMethod,
        debit_amount: calcDebitAmt,
        fee_amount: calcFeeAmt,
        notes: notes.trim() || `${txType} transaction for ${customerName}. Credit: ${creditMethod} (+$${calcCreditAmt}), Debit: ${debitMethod} (-$${calcDebitAmt}).`
      });

      setTxSuccess('LEDGER ENTRY STORED SUCCESSFULLY. RUNNING BALANCES RECALCULATED.');
      setCustomerName('');
      setCustomerAmount('');
      setNotes('');
      
      // Refresh statistics
      fetchData();
    } catch (err) {
      console.error(err);
      setTxError(err instanceof Error ? err.message : 'System double-entry ledger failure.');
    } finally {
      setIsSubmittingTx(false);
    }
  };

  // 7. Admin Wallet Adjustments
  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdjError('');
    setAdjSuccess('');

    const amt = parseFloat(adjustAmount);
    if (isNaN(amt)) {
      setAdjError('Please enter a valid numeric pool value.');
      return;
    }

    if (!adjustNotes.trim()) {
      setAdjError('Audit log adjustment reason is strictly required.');
      return;
    }

    setIsSubmittingAdj(true);

    try {
      await db.adjustWalletBalance(adjustMethod, amt, adjustNotes.trim());
      setAdjSuccess(`POOL SET TO $${amt.toFixed(2)}. BALANCE ADJUSTMENT NOTATION SAVED TO LEDGER.`);
      setAdjustAmount('');
      setAdjustNotes('');
      
      // Refresh
      fetchData();
    } catch (err) {
      console.error(err);
      setAdjError(err instanceof Error ? err.message : 'System adjustment error.');
    } finally {
      setIsSubmittingAdj(false);
    }
  };

  // 8. Manual Snapshot daily close
  const handleDailyCloseSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSnapError('');
    setSnapSuccess('');

    if (!snapshotDate) {
      setSnapError('Please pick a calendar date for the closing snap.');
      return;
    }

    setIsSubmittingSnap(true);

    try {
      const snap = await db.takeDailyClosingSnapshot(snapshotDate);
      setSnapSuccess(`SNAPSHOT SECURED FOR ${snapshotDate}. Closing: DP2P: $${snap.dp2p_close.toFixed(2)}, CRYPTO: $${snap.crypto_close.toFixed(2)}, CASH: $${snap.cash_close.toFixed(2)}.`);
      
      // Refresh
      fetchData();
    } catch (err) {
      console.error(err);
      setSnapError(err instanceof Error ? err.message : 'Snapshot compilation failed.');
    } finally {
      setIsSubmittingSnap(false);
    }
  };

  // 9. Excel Multi-Sheet Generator - exports ALL data regardless of filters
  const [isExporting, setIsExporting] = useState(false);

  const triggerExcelExport = async () => {
    try {
      setIsExporting(true);
      const wb = XLSX.utils.book_new();

      // Fetch all transactions (unfiltered) so the export contains every record
      const allTransactions = await db.getTransactions();

      // Sheet 1: Real-time balances
      const balData = balances.map(b => ({
        'Payment Method (Asset Pool)': b.method,
        'Current Balance ($)': b.current_balance,
        'Last Synchronized': new Date(b.updated_at).toLocaleString()
      }));
      const wsBal = XLSX.utils.json_to_sheet(balData);
      XLSX.utils.book_append_sheet(wb, wsBal, 'Running Balances');

      // Sheet 2: Full Ledger (all columns, all rows)
      const txData = allTransactions.map(t => ({
        'Transaction ID': t.id,
        'Created At': new Date(t.created_at).toLocaleString(),
        'Transaction Type': t.type,
        'Customer Name': t.customer_name,
        'Credit Method (Inflow Wallet)': t.credit_method,
        'Credit Amount ($)': t.credit_amount,
        'Debit Method (Outflow Wallet)': t.debit_method,
        'Debit Amount ($)': t.debit_amount,
        'Fee Collected ($)': t.fee_amount,
        'Notes / Audit Details': t.notes
      }));
      const wsTx = XLSX.utils.json_to_sheet(txData);
      XLSX.utils.book_append_sheet(wb, wsTx, 'Full Ledger');

      // Sheet 3: Historical closings
      const closeData = closings.map(c => ({
        'Snapshot Date': c.snapshot_date,
        'DP2P Close ($)': c.dp2p_close,
        'USDT/CRYPTO Close ($)': c.crypto_close,
        'ECOCASH Close ($)': c.ecocash_close,
        'INNBUCKS Close ($)': c.innbucks_close,
        'CASH Close ($)': c.cash_close,
        'Total Portfolio ($)': Number((c.dp2p_close + c.crypto_close + c.ecocash_close + c.innbucks_close + c.cash_close).toFixed(2)),
        'Captured At': new Date(c.created_at).toLocaleString()
      }));
      const wsClose = XLSX.utils.json_to_sheet(closeData);
      XLSX.utils.book_append_sheet(wb, wsClose, 'Daily Snapshots');

      XLSX.writeFile(wb, `ChainForge_Ledger_Full_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (err) {
      console.error('Excel compile error:', err);
      alert('Failed to generate Excel worksheet. Check your system dependencies.');
    } finally {
      setIsExporting(false);
    }
  };

  // Helper styles for payment methods HSL
  const getMethodStyles = (method: PaymentMethod) => {
    switch (method) {
      case 'DP2P': return { text: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', glow: 'neon-border-cyan' };
      case 'USDT_CRYPTO': return { text: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30', glow: 'neon-border-purple' };
      case 'ECOCASH': return { text: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', glow: 'border-emerald-500/40 shadow-emerald-500/5' };
      case 'INNBUCKS': return { text: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30', glow: 'border-amber-500/40 shadow-amber-500/5' };
      case 'CASH': return { text: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/30', glow: 'border-rose-500/40 shadow-rose-500/5' };
    }
  };

  // 10. Summary Metrics Calculations
  const totalBalancesUSD = balances.reduce((sum, b) => sum + b.current_balance, 0);
  const totalFeesUSD = transactions.reduce((sum, t) => sum + t.fee_amount, 0);
  const totalTxCount = transactions.length;

  if (!isClient || !adminUser) return null;

  return (
    <div className="min-h-screen flex flex-col font-sans">
      
      {/* 1. Dashboard Header */}
      <header className="border-b border-border glass-panel sticky top-0 z-50 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="h-9 w-9 rounded-lg bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center border border-cyan-400/20">
              <Terminal className="h-5 w-5 text-white" />
            </Link>
            <div>
              <span className="font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 text-base uppercase">
                ChainForge Ledger
              </span>
              <span className="ml-2 font-mono text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800/60 tracking-widest uppercase">
                {adminUser.mode === 'SUPABASE' ? 'Supabase Sync' : 'Sandbox Fallback'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link 
              href="/analytics"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono tracking-wider text-slate-400 hover:text-cyan-400 transition-colors uppercase"
            >
              <TrendingUp className="h-3.5 w-3.5" /> Historical Closing View
            </Link>

            <button 
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-border hover:bg-input hover:text-primary transition-all duration-300 shadow-sm"
              title="Toggle system theme"
              id="dash-theme-toggle"
            >
              {theme === 'dark' ? <Sun className="h-4.5 w-4.5 text-yellow-400" /> : <Moon className="h-4.5 w-4.5 text-slate-700" />}
            </button>

            <div className="h-6 w-px bg-border hidden sm:block" />

            <div className="hidden md:flex flex-col items-end text-right font-mono text-[10px]">
              <span className="text-slate-400 font-bold uppercase">{adminUser.email}</span>
              <span className="text-slate-500 uppercase tracking-widest text-[8px]">Session SECURE</span>
            </div>

            <button 
              onClick={handleLogout}
              className="p-2 rounded-lg border border-red-500/25 bg-red-500/5 hover:bg-red-500/10 text-red-400 hover:text-red-300 transition-all duration-300 flex items-center justify-center gap-1.5"
              id="dash-logout-btn"
              title="Logout session"
            >
              <LogOut className="h-4 w-4" />
              <span className="text-[10px] font-mono tracking-widest uppercase hidden lg:inline">SecLogout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8 relative z-10">
        
        {/* Mobile Navigation fallback */}
        <div className="sm:hidden flex justify-center gap-4">
          <Link 
            href="/analytics"
            className="flex items-center gap-1.5 text-xs font-mono tracking-wider text-cyan-400 border border-cyan-500/30 p-2 rounded-lg bg-cyan-950/20"
          >
            <TrendingUp className="h-3.5 w-3.5" /> CLOSING VIEW
          </Link>
        </div>

        {/* 2. Top Summary Analytics Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Net Liquidity */}
          <div className="p-6 rounded-2xl glass-panel relative border-cyan-500/10 flex flex-col gap-1 items-start text-left shadow-lg">
            <span className="text-[9px] font-mono tracking-widest text-slate-400 uppercase">
              TOTAL PORTFOLIO NET LIQUIDITY
            </span>
            <span className="text-3xl font-extrabold text-cyan-400 font-mono tracking-wider">
              ${totalBalancesUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <div className="mt-2 text-[10px] font-mono text-slate-500 flex items-center gap-1">
              <Coins className="h-3.5 w-3.5 text-cyan-500 animate-pulse" /> Summed values of all 5 liquidity methods.
            </div>
          </div>

          {/* Revenue */}
          <div className="p-6 rounded-2xl glass-panel relative border-purple-500/10 flex flex-col gap-1 items-start text-left shadow-lg">
            <span className="text-[9px] font-mono tracking-widest text-slate-400 uppercase">
              TOTAL ACCRUED REVENUE (FEES)
            </span>
            <span className="text-3xl font-extrabold text-purple-400 font-mono tracking-wider">
              ${totalFeesUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <div className="mt-2 text-[10px] font-mono text-slate-500 flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-purple-500" /> Revenue generated from administrative service fees.
            </div>
          </div>

          {/* Ledger Events */}
          <div className="p-6 rounded-2xl glass-panel relative border-border flex flex-col gap-1 items-start text-left shadow-lg">
            <span className="text-[9px] font-mono tracking-widest text-slate-400 uppercase">
              TOTAL AUDIT LEDGER EVENTS
            </span>
            <span className="text-3xl font-extrabold text-slate-200 font-mono tracking-wider">
              {totalTxCount} <span className="text-slate-500 text-xs">EVENTS</span>
            </span>
            <div className="mt-2 text-[10px] font-mono text-slate-500 flex items-center gap-1">
              <Terminal className="h-3.5 w-3.5 text-slate-400" /> Total historical transaction inputs log.
            </div>
          </div>
        </section>

        {/* 3. Real-Time Running Balances Grid (5 Wallets) */}
        <section className="flex flex-col gap-3">
          <h3 className="font-mono text-xs text-slate-400 tracking-widest uppercase text-left">
            Real-Time Running Pool Status
          </h3>
          
          {isLoadingData ? (
            <div className="h-32 rounded-2xl glass-panel border-border flex items-center justify-center">
              <RefreshCw className="h-6 w-6 text-cyan-400 animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {balances.map((w, idx) => {
                const styles = getMethodStyles(w.method)!;
                const balancePercentOfTotal = totalBalancesUSD > 0 
                  ? Number(((Math.max(w.current_balance, 0) / totalBalancesUSD) * 100).toFixed(1)) 
                  : 0;

                return (
                  <div 
                    key={idx}
                    className={`p-5 rounded-2xl glass-panel relative flex flex-col justify-between items-start text-left min-h-[140px] transition-all duration-300 hover:-translate-y-1 ${styles.glow}`}
                  >
                    {/* HSL stylized top header */}
                    <div className="w-full flex items-center justify-between mb-3">
                      <div className={`p-2 rounded-lg ${styles.bg} ${styles.text}`}>
                        <Wallet className="h-4.5 w-4.5" />
                      </div>
                      <span className="font-mono text-[9px] text-slate-500 font-bold uppercase">
                        {balancePercentOfTotal}% POOL
                      </span>
                    </div>

                    {/* Balance */}
                    <div className="w-full">
                      <span className="font-mono text-[9px] tracking-wider text-slate-500 uppercase block">
                        {w.method === 'USDT_CRYPTO' ? 'USDT / CRYPTO' : w.method}
                      </span>
                      <span className="text-xl font-extrabold font-mono tracking-tight block">
                        ${w.current_balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    {/* Progress track showing pool ratio */}
                    <div className="w-full mt-3 bg-border/40 h-1 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${styles.text.replace('text-', 'bg-')}`} 
                        style={{ width: `${balancePercentOfTotal}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. Controls section: Transaction Form on Left, Daily Close / Adjustments on Right */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* A. Advanced Double-Entry Transaction Form (Col-Span 7) */}
          <div className="lg:col-span-7 rounded-2xl glass-panel relative border-cyan-500/10 p-6 flex flex-col gap-6 text-left shadow-2xl">
            
            {/* Header border decorator */}
            <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-cyan-400 rounded-tl-xl" />
            <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-purple-500 rounded-tr-xl" />

            <div className="border-b border-border pb-4">
              <h3 className="text-lg font-bold tracking-wide uppercase flex items-center gap-2">
                <ArrowRightLeft className="h-5 w-5 text-cyan-400 animate-pulse" />
                Ledger Event Registry
              </h3>
              <p className="text-xs text-slate-500 font-mono uppercase tracking-widest mt-1">
                Enter balanced double-entry transaction matching accounting matrices
              </p>
            </div>

            <form onSubmit={handleCreateTransaction} className="flex flex-col gap-5">
              
              {/* Event Type Select buttons */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
                  LEDGER TRANSACTION TYPE
                </label>
                <div className="grid grid-cols-3 gap-2 bg-input p-1 rounded-xl border border-border">
                  {[
                    { val: 'DEPOSIT', label: 'Deposit' },
                    { val: 'WITHDRAWAL', label: 'Withdrawal' },
                    { val: 'INTERNAL_TRANSFER', label: 'Internal' }
                  ].map((t, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setTxType(t.val as TransactionType)}
                      className={`py-2 text-xs font-mono uppercase tracking-widest rounded-lg transition-all ${
                        txType === t.val 
                          ? 'bg-gradient-to-r from-cyan-500/20 to-purple-600/20 text-cyan-400 border border-cyan-500/30' 
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                      }`}
                      id={`tx-type-btn-${t.val}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Core Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Customer Identifier */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
                    {txType === 'INTERNAL_TRANSFER' ? 'INITIATOR / DETAILS' : 'CUSTOMER IDENTIFIER'}
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={txType === 'INTERNAL_TRANSFER' ? 'SYSTEM REBALANCING' : 'Jane Doe (Ref: 998)'}
                    className="bg-input border border-border focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 rounded-xl py-2.5 px-4 text-sm outline-none transition-all"
                    required
                  />
                </div>

                {/* Amount input */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
                    {txType === 'INTERNAL_TRANSFER' ? 'TRANSFER AMOUNT ($)' : 'CUSTOMER PAYMENT AMOUNT ($)'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={customerAmount}
                    onChange={(e) => setCustomerAmount(e.target.value)}
                    placeholder="100.00"
                    className="bg-input border border-border focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 rounded-xl py-2.5 px-4 text-sm font-mono outline-none transition-all"
                    required
                  />
                </div>
              </div>

              {/* Dynamic Wallets Entry */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Credit Wallet Selector */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-mono tracking-widest text-slate-400 uppercase flex items-center gap-1">
                    INFLOW METHOD (CREDIT WALLET) <span title="Our pool balance INCREASES" className="cursor-help"><HelpCircle className="h-3 w-3 text-slate-500" /></span>
                  </label>
                  <select
                    value={creditMethod}
                    onChange={(e) => setCreditMethod(e.target.value as PaymentMethod)}
                    className="bg-input border border-border focus:border-cyan-500 rounded-xl py-2.5 px-3 text-sm outline-none font-mono"
                    id="credit-method-select"
                  >
                    {['DP2P', 'USDT_CRYPTO', 'ECOCASH', 'INNBUCKS', 'CASH'].map((m) => (
                      <option key={m} value={m}>{m === 'USDT_CRYPTO' ? 'USDT/CRYPTO' : m}</option>
                    ))}
                  </select>
                </div>

                {/* Debit Wallet Selector */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-mono tracking-widest text-slate-400 uppercase flex items-center gap-1">
                    OUTFLOW METHOD (DEBIT WALLET) <span title="Our pool balance DECREASES" className="cursor-help"><HelpCircle className="h-3 w-3 text-slate-500" /></span>
                  </label>
                  <select
                    value={debitMethod}
                    onChange={(e) => setDebitMethod(e.target.value as PaymentMethod)}
                    className="bg-input border border-border focus:border-cyan-500 rounded-xl py-2.5 px-3 text-sm outline-none font-mono"
                    id="debit-method-select"
                  >
                    {['DP2P', 'USDT_CRYPTO', 'ECOCASH', 'INNBUCKS', 'CASH'].map((m) => (
                      <option key={m} value={m}>{m === 'USDT_CRYPTO' ? 'USDT/CRYPTO' : m}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Service Fee calculator controls (Not visible for internal rebalance) */}
              {txType !== 'INTERNAL_TRANSFER' && (
                <div className="p-4 bg-input rounded-xl border border-border/80 flex flex-col gap-4">
                  <span className="font-mono text-[9px] text-cyan-400 font-bold tracking-widest uppercase">
                    SERVICE FEE CONFIGURATOR
                  </span>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Fee percent */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] font-mono text-slate-500 uppercase">
                        Service Fee Percentage (%)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={feePercent}
                        onChange={(e) => setFeePercent(e.target.value)}
                        placeholder="10"
                        className="bg-background border border-border focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 rounded-xl py-2 px-3 text-xs font-mono outline-none transition-all"
                      />
                    </div>

                    {/* Mode calculation */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] font-mono text-slate-500 uppercase">
                        Calculation Protocol
                      </label>
                      <div className="grid grid-cols-2 gap-2 p-0.5 bg-background rounded-lg border border-border">
                        <button
                          type="button"
                          onClick={() => setFeeCalcMode('EXCLUSIVE')}
                          className={`py-1.5 text-[10px] font-mono uppercase rounded transition-all ${
                            feeCalcMode === 'EXCLUSIVE' 
                              ? 'bg-cyan-500/20 text-cyan-400 font-bold' 
                              : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          Exclusive (+Fee)
                        </button>
                        <button
                          type="button"
                          onClick={() => setFeeCalcMode('INCLUSIVE')}
                          className={`py-1.5 text-[10px] font-mono uppercase rounded transition-all ${
                            feeCalcMode === 'INCLUSIVE' 
                              ? 'bg-cyan-500/20 text-cyan-400 font-bold' 
                              : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          Inclusive (-Fee)
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Transaction Notes */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
                  AUDIT NOTES (OPTIONAL)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Insert payment receipts code, platform username, or rebalance rationale."
                  className="bg-input border border-border focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 rounded-xl py-2 px-4 text-xs font-sans outline-none h-16 resize-none transition-all"
                />
              </div>

              {/* Safe balanced preview indicator */}
              <div className="p-4 bg-gradient-to-tr from-cyan-950/20 via-purple-950/10 to-transparent border border-cyan-500/20 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="text-left font-mono space-y-1">
                  <span className="text-[8px] text-cyan-400 font-bold tracking-widest block uppercase">
                    DOUBLE-ENTRY PREVIEW MATCH
                  </span>
                  <div className="text-xs text-slate-300 space-y-0.5">
                    <div>Inflow: <span className="text-emerald-400">+{creditMethod}</span> receives <span className="text-emerald-400 font-bold">${calcCreditAmt.toFixed(2)}</span></div>
                    <div>Outflow: <span className="text-rose-400">-{debitMethod}</span> releases <span className="text-rose-400 font-bold">${calcDebitAmt.toFixed(2)}</span></div>
                    {txType !== 'INTERNAL_TRANSFER' && (
                      <div>Revenue: <span className="text-purple-400">+$Fees</span> receives <span className="text-purple-400 font-bold">${calcFeeAmt.toFixed(2)}</span></div>
                    )}
                  </div>
                </div>
                <div className="h-9 px-3 py-1 rounded bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                  <span className="font-mono text-[9px] text-cyan-400 tracking-widest uppercase font-extrabold">
                    LEDGER BALANCED
                  </span>
                </div>
              </div>

              {/* Status responses */}
              {txError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-xs font-mono text-left leading-relaxed">
                  {txError}
                </div>
              )}
              {txSuccess && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-lg text-xs font-mono text-left leading-relaxed animate-pulse">
                  {txSuccess}
                </div>
              )}

              {/* Submit Ledger entry */}
              <button
                type="submit"
                disabled={isSubmittingTx}
                className="py-3 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 disabled:from-cyan-950 disabled:to-purple-950 text-white font-mono text-xs tracking-widest uppercase rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-[0_4px_15px_rgba(6,182,212,0.2)] border border-cyan-400/20"
                id="tx-submit-btn"
              >
                {isSubmittingTx ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    PROCESSING ENTRY...
                  </>
                ) : (
                  <>
                    Commit Double-Entry Record
                    <ArrowRight className="h-4 w-4 text-white" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* B. Admin controls panel: Adjustment and Closing (Col-Span 5) */}
          <div className="lg:col-span-5 flex flex-col gap-8">
            
            {/* 1. Daily Closing Snapshots Panel */}
            <div className="rounded-2xl glass-panel relative border-purple-500/10 p-6 flex flex-col gap-4 text-left shadow-xl">
              <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-purple-500 rounded-tl-xl" />
              
              <div className="border-b border-border pb-3">
                <h4 className="text-sm font-bold tracking-wide uppercase flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-purple-400 animate-pulse" />
                  Daily Snapshot Matrix
                </h4>
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mt-1">
                  Freeze and record historical closing balance snaphots
                </p>
              </div>

              <form onSubmit={handleDailyCloseSnapshot} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-mono tracking-widest text-slate-400 uppercase">
                    PICK CALENDAR CLOSE DATE
                  </label>
                  <input
                    type="date"
                    value={snapshotDate}
                    onChange={(e) => setSnapshotDate(e.target.value)}
                    className="bg-input border border-border focus:border-purple-500 rounded-xl py-2 px-3 text-xs font-mono outline-none transition-all text-slate-300"
                    required
                  />
                </div>

                {snapError && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-2.5 rounded-lg text-[11px] font-mono leading-relaxed">
                    {snapError}
                  </div>
                )}
                {snapSuccess && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-2.5 rounded-lg text-[11px] font-mono leading-relaxed">
                    {snapSuccess}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmittingSnap}
                  className="py-2.5 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-950/50 text-white font-mono text-[10px] tracking-widest uppercase rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-[0_4px_10px_rgba(168,85,247,0.2)] border border-purple-500/20 animate-pulse"
                >
                  {isSubmittingSnap ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      SECURING VAULT SNAPSHOT...
                    </>
                  ) : (
                    <>
                      Execute Manual Daily Close
                      <CheckCircle className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* 2. Admin Wallet Capitalization / Adjustments Panel */}
            <div className="rounded-2xl glass-panel relative border-rose-500/10 p-6 flex flex-col gap-4 text-left shadow-xl">
              <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-rose-500 rounded-tr-xl" />
              
              <div className="border-b border-border pb-3">
                <h4 className="text-sm font-bold tracking-wide uppercase flex items-center gap-1.5 text-rose-400">
                  <AlertCircle className="h-4 w-4 animate-bounce" />
                  Admin Liquidity Infusion
                </h4>
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mt-1">
                  Adjust corporate wallets directly (initial capitalization)
                </p>
              </div>

              <form onSubmit={handleAdjustBalance} className="flex flex-col gap-4">
                
                <div className="grid grid-cols-2 gap-3">
                  {/* Method */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[9px] font-mono tracking-widest text-slate-400 uppercase">
                      SELECT POOL
                    </label>
                    <select
                      value={adjustMethod}
                      onChange={(e) => setAdjustMethod(e.target.value as PaymentMethod)}
                      className="bg-input border border-border focus:border-rose-500 rounded-lg py-2 px-2.5 text-xs outline-none font-mono"
                    >
                      {['DP2P', 'USDT_CRYPTO', 'ECOCASH', 'INNBUCKS', 'CASH'].map((m) => (
                        <option key={m} value={m}>{m === 'USDT_CRYPTO' ? 'USDT/CRYPTO' : m}</option>
                      ))}
                    </select>
                  </div>

                  {/* Absolute Value */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[9px] font-mono tracking-widest text-slate-400 uppercase">
                      SET ABSOLUTE VALUE ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={adjustAmount}
                      onChange={(e) => setAdjustAmount(e.target.value)}
                      placeholder="10000.00"
                      className="bg-input border border-border focus:border-rose-500 rounded-lg py-2 px-2.5 text-xs font-mono outline-none"
                      required
                    />
                  </div>
                </div>

                {/* Audit Rationale */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-mono tracking-widest text-slate-400 uppercase">
                    AUDIT LOG RATIONALE
                  </label>
                  <input
                    type="text"
                    value={adjustNotes}
                    onChange={(e) => setAdjustNotes(e.target.value)}
                    placeholder="Initial capital infusion / discrepancy override"
                    className="bg-input border border-border focus:border-rose-500 rounded-lg py-2 px-2.5 text-xs font-sans outline-none"
                    required
                  />
                </div>

                {adjError && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-2.5 rounded-lg text-[11px] font-mono leading-relaxed">
                    {adjError}
                  </div>
                )}
                {adjSuccess && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-2.5 rounded-lg text-[11px] font-mono leading-relaxed">
                    {adjSuccess}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmittingAdj}
                  className="py-2.5 bg-rose-600 hover:bg-rose-500 disabled:bg-rose-950/50 text-white font-mono text-[10px] tracking-widest uppercase rounded-lg flex items-center justify-center gap-1.5 transition-all border border-rose-500/20 shadow-[0_4px_10px_rgba(244,63,94,0.15)]"
                >
                  {isSubmittingAdj ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      SAVING AUDIT OVERRIDE...
                    </>
                  ) : (
                    <>
                      Commit Adjustment Override
                      <Plus className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* 3. Clear All Data Panel */}
            <div className="rounded-2xl glass-panel relative border-red-500/10 p-6 flex flex-col gap-4 text-left shadow-xl">
              <div className="flex justify-end">
                <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-red-500 rounded-bl-xl" />
              </div>

              <div className="border-b border-border pb-3">
                <h4 className="text-sm font-bold tracking-wide uppercase flex items-center gap-1.5 text-red-400">
                  <AlertCircle className="h-4 w-4" />
                  Danger Zone
                </h4>
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mt-1">
                  Wipe all ledger data, balances, and snapshots
                </p>
              </div>

              {!showClearConfirm ? (
                <button
                  onClick={() => setShowClearConfirm(true)}
                  className="py-2.5 bg-red-700 hover:bg-red-600 text-white font-mono text-[10px] tracking-widest uppercase rounded-lg flex items-center justify-center gap-1.5 transition-all border border-red-500/30 shadow-[0_4px_10px_rgba(239,68,68,0.2)]"
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  Clear All Data
                </button>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-3 rounded-lg text-[11px] font-mono leading-relaxed">
                    This will permanently delete ALL transactions, reset all wallet
                    balances to $0.00, and remove all daily closing snapshots.
                    This action cannot be undone.
                  </div>
                  {clearError && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-2.5 rounded-lg text-[11px] font-mono">
                      {clearError}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => { setShowClearConfirm(false); setClearError(''); }}
                      disabled={isClearing}
                      className="py-2 bg-input border border-border hover:bg-border text-slate-300 font-mono text-[10px] tracking-widest uppercase rounded-lg transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={async () => {
                        setIsClearing(true);
                        setClearError('');
                        try {
                          await db.clearAllData();
                          setShowClearConfirm(false);
                          fetchData();
                        } catch (err) {
                          setClearError(err instanceof Error ? err.message : 'Clear failed.');
                        } finally {
                          setIsClearing(false);
                        }
                      }}
                      disabled={isClearing}
                      className="py-2 bg-red-700 hover:bg-red-600 disabled:bg-red-950/50 text-white font-mono text-[10px] tracking-widest uppercase rounded-lg flex items-center justify-center gap-1.5 transition-all border border-red-500/30"
                    >
                      {isClearing ? (
                        <><RefreshCw className="h-3.5 w-3.5 animate-spin" /> Clearing...</>
                      ) : (
                        <><AlertCircle className="h-3.5 w-3.5" /> Confirm Wipe</>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 5. Real-Time Transaction Log Data Grid */}
        <section className="rounded-2xl glass-panel relative border-border p-6 flex flex-col gap-6 text-left shadow-2xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <h3 className="text-lg font-bold tracking-wide uppercase flex items-center gap-2">
                <Terminal className="h-5 w-5 text-purple-400" />
                Ledger Event History
              </h3>
              <p className="text-xs text-slate-500 font-mono uppercase tracking-widest mt-1">
                Administrative double-entry ledger event audit logs
              </p>
            </div>
            
            <button
              onClick={triggerExcelExport}
              disabled={isExporting || isLoadingData}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-950/50 text-white font-mono text-xs tracking-wider uppercase rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-[0_4px_15px_rgba(16,185,129,0.2)] border border-emerald-500/20 self-start md:self-auto"
              id="excel-export-btn"
            >
              {isExporting ? (
                <><RefreshCw className="h-4 w-4 animate-spin" /> Exporting...</>
              ) : (
                <><FileSpreadsheet className="h-4.5 w-4.5" /> Export Full Excel Report</>
              )}
            </button>
          </div>

          {/* Filters Area */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 p-4 bg-input rounded-xl border border-border/80">
            {/* Filter by Type */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[8px] font-mono tracking-widest text-slate-500 uppercase">
                Filter Event Type
              </label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as TransactionType | 'ALL')}
                className="bg-background border border-border rounded-lg py-1.5 px-2 text-xs font-mono text-slate-300 outline-none"
              >
                <option value="ALL">ALL TYPES</option>
                <option value="DEPOSIT">DEPOSITS</option>
                <option value="WITHDRAWAL">WITHDRAWALS</option>
                <option value="INTERNAL_TRANSFER">INTERNAL TRANSFERS</option>
              </select>
            </div>

            {/* Filter by Method */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[8px] font-mono tracking-widest text-slate-500 uppercase">
                Filter Wallet Pool
              </label>
              <select
                value={filterMethod}
                onChange={(e) => setFilterMethod(e.target.value as PaymentMethod | 'ALL')}
                className="bg-background border border-border rounded-lg py-1.5 px-2 text-xs font-mono text-slate-300 outline-none"
              >
                <option value="ALL">ALL WALLETS</option>
                <option value="DP2P">DP2P</option>
                <option value="USDT_CRYPTO">USDT/CRYPTO</option>
                <option value="ECOCASH">ECOCASH</option>
                <option value="INNBUCKS">INNBUCKS</option>
                <option value="CASH">CASH</option>
              </select>
            </div>

            {/* Search by Customer */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[8px] font-mono tracking-widest text-slate-500 uppercase">
                Search Customer
              </label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={searchCustomer}
                  onChange={(e) => setSearchCustomer(e.target.value)}
                  placeholder="Jane Doe..."
                  className="w-full bg-background border border-border rounded-lg py-1.5 pl-8 pr-2 text-xs font-sans text-slate-300 outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* Filter Start Date */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[8px] font-mono tracking-widest text-slate-500 uppercase">
                Start Date
              </label>
              <input
                type="date"
                value={filterStartDate}
                onChange={(e) => setFilterStartDate(e.target.value)}
                className="bg-background border border-border rounded-lg py-1.5 px-2 text-xs font-mono text-slate-300 outline-none focus:border-cyan-500"
              />
            </div>

            {/* Filter End Date */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[8px] font-mono tracking-widest text-slate-500 uppercase">
                End Date
              </label>
              <input
                type="date"
                value={filterEndDate}
                onChange={(e) => setFilterEndDate(e.target.value)}
                className="bg-background border border-border rounded-lg py-1.5 px-2 text-xs font-mono text-slate-300 outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Data Grid Table */}
          <div className="overflow-x-auto w-full border border-border rounded-xl">
            {isLoadingData ? (
              <div className="h-48 flex items-center justify-center bg-input">
                <RefreshCw className="h-8 w-8 text-cyan-400 animate-spin" />
              </div>
            ) : transactions.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center bg-input text-slate-500 gap-2">
                <AlertCircle className="h-8 w-8 text-slate-600" />
                <p className="font-mono text-xs uppercase tracking-widest">No matching ledger events recorded.</p>
              </div>
            ) : (
              <table className="w-full text-left font-sans text-xs border-collapse">
                <thead>
                  <tr className="bg-input border-b border-border text-[9px] font-mono tracking-widest text-slate-400 uppercase">
                    <th className="py-3 px-4 font-bold">Timestamp</th>
                    <th className="py-3 px-4 font-bold">Type</th>
                    <th className="py-3 px-4 font-bold">Identifier</th>
                    <th className="py-3 px-4 font-bold text-center">Inflow (+)</th>
                    <th className="py-3 px-4 font-bold text-center">Outflow (-)</th>
                    <th className="py-3 px-4 font-bold text-center">Fee ($)</th>
                    <th className="py-3 px-4 font-bold">Audit Details / Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {transactions.map((t) => {
                    const typeLabel = t.type === 'DEPOSIT' 
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : t.type === 'WITHDRAWAL' 
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/20';

                    return (
                      <tr 
                        key={t.id} 
                        className="hover:bg-white/[0.02] transition-colors duration-200 border-b border-border/40 font-sans"
                      >
                        <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                          {new Date(t.created_at).toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-mono uppercase border ${typeLabel}`}>
                            {t.type}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-200">
                          {t.customer_name}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-mono text-emerald-400 block font-bold">
                            +${t.credit_amount.toFixed(2)}
                          </span>
                          <span className="text-[9px] font-mono text-slate-500 uppercase">
                            ({t.credit_method === 'USDT_CRYPTO' ? 'CRYPTO' : t.credit_method})
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-mono text-rose-400 block font-bold">
                            -${t.debit_amount.toFixed(2)}
                          </span>
                          <span className="text-[9px] font-mono text-slate-500 uppercase">
                            ({t.debit_method === 'USDT_CRYPTO' ? 'CRYPTO' : t.debit_method})
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-purple-400 font-bold">
                          ${t.fee_amount.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-slate-400 max-w-xs truncate" title={t.notes}>
                          {t.notes}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>

      {/* 6. Footer */}
      <footer className="border-t border-border py-4 mt-12 glass-panel transition-colors duration-300 text-xs font-mono text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; 2026 CHAINFORGE SYSTEMS INC. CORE LEDGER GATEWAY.</span>
          <span className="flex items-center gap-1"><Shield className="h-3.5 w-3.5 text-cyan-400" /> SECURE ADMINISTRATIVE DEPLOYMENT</span>
        </div>
      </footer>
    </div>
  );
}
