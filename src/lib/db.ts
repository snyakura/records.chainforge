import { createClient } from '@supabase/supabase-js';

// Types representing our schema
export type PaymentMethod = 'DP2P' | 'USDT_CRYPTO' | 'ECOCASH' | 'INNBUCKS' | 'CASH';
export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'INTERNAL_TRANSFER';

export interface Transaction {
  id: string;
  created_at: string;
  created_by?: string | null;
  type: TransactionType;
  customer_name: string;
  credit_method: PaymentMethod;
  credit_amount: number;
  debit_method: PaymentMethod;
  debit_amount: number;
  fee_amount: number;
  notes: string;
}

export interface WalletBalance {
  method: PaymentMethod;
  current_balance: number;
  updated_at: string;
}

export interface DailyClosingBalance {
  id: string;
  snapshot_date: string; // YYYY-MM-DD
  dp2p_close: number;
  crypto_close: number;
  ecocash_close: number;
  innbucks_close: number;
  cash_close: number;
  created_at: string;
}

// Check for Supabase configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = !!(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== 'YOUR_SUPABASE_URL' && 
  supabaseAnonKey !== 'YOUR_SUPABASE_ANON_KEY'
);

// Initialize Supabase if configured
export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

// Initial balances helper
const INITIAL_BALANCES: Record<PaymentMethod, number> = {
  DP2P: 0.00,
  USDT_CRYPTO: 0.00,
  ECOCASH: 0.00,
  INNBUCKS: 0.00,
  CASH: 0.00
};

// ----------------------------------------------------
// LOCAL STORAGE MOCK DB IMPLEMENTATION (FALLBACK)
// ----------------------------------------------------
const getLocalData = <T>(key: string, defaultValue: T): T => {
  if (typeof window === 'undefined') return defaultValue;
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : defaultValue;
};

const setLocalData = <T>(key: string, data: T): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(data));
};

const getLocalBalances = (): Record<PaymentMethod, number> => {
  return getLocalData<Record<PaymentMethod, number>>('cf_wallet_balances', INITIAL_BALANCES);
};

const getLocalTransactions = (): Transaction[] => {
  return getLocalData<Transaction[]>('cf_transactions', []);
};

const getLocalClosingBalances = (): DailyClosingBalance[] => {
  return getLocalData<DailyClosingBalance[]>('cf_closing_balances', []);
};

// ----------------------------------------------------
// UNIFIED DB INTERFACE METHODS
// ----------------------------------------------------

export const db = {
  /**
   * Fetch current running balances for all wallets
   */
  async getWalletBalances(): Promise<WalletBalance[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('wallet_balances')
        .select('*')
        .order('method', { ascending: true });
      
      if (error) {
        console.error('Supabase getWalletBalances error:', error);
        throw error;
      }
      return data as WalletBalance[];
    } else {
      // Fallback
      const balances = getLocalBalances();
      const now = new Date().toISOString();
      return Object.entries(balances).map(([method, val]) => ({
        method: method as PaymentMethod,
        current_balance: val,
        updated_at: now
      }));
    }
  },

  /**
   * Fetch all ledger transactions, optionally filtered
   */
  async getTransactions(filters?: {
    type?: TransactionType | 'ALL';
    method?: PaymentMethod | 'ALL';
    customerName?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<Transaction[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('transactions').select('*').order('created_at', { ascending: false });

      if (filters?.type && filters.type !== 'ALL') {
        query = query.eq('type', filters.type);
      }
      
      if (filters?.method && filters.method !== 'ALL') {
        query = query.or(`credit_method.eq.${filters.method},debit_method.eq.${filters.method}`);
      }

      if (filters?.customerName) {
        query = query.ilike('customer_name', `%${filters.customerName}%`);
      }

      if (filters?.startDate) {
        query = query.gte('created_at', `${filters.startDate}T00:00:00.000Z`);
      }

      if (filters?.endDate) {
        query = query.lte('created_at', `${filters.endDate}T23:59:59.999Z`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Transaction[];
    } else {
      // Fallback
      let txs = getLocalTransactions();

      // Apply filtering locally
      if (filters?.type && filters.type !== 'ALL') {
        txs = txs.filter(t => t.type === filters.type);
      }

      if (filters?.method && filters.method !== 'ALL') {
        txs = txs.filter(t => t.credit_method === filters.method || t.debit_method === filters.method);
      }

      if (filters?.customerName) {
        const queryLower = filters.customerName.toLowerCase();
        txs = txs.filter(t => t.customer_name.toLowerCase().includes(queryLower));
      }

      if (filters?.startDate) {
        const start = new Date(filters.startDate).getTime();
        txs = txs.filter(t => new Date(t.created_at).getTime() >= start);
      }

      if (filters?.endDate) {
        // end date is inclusive of the whole day
        const end = new Date(`${filters.endDate}T23:59:59.999Z`).getTime();
        txs = txs.filter(t => new Date(t.created_at).getTime() <= end);
      }

      // Sort descending by created_at
      return txs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
  },

  /**
   * Create a double-entry transaction
   * Automatically updates wallet balances (simulating the PostgreSQL triggers)
   */
  async createTransaction(txInput: Omit<Transaction, 'id' | 'created_at'>): Promise<Transaction> {
    if (isSupabaseConfigured && supabase) {
      // With Supabase, trigger 'trg_update_wallet_balances' handles balances automatically
      const { data, error } = await supabase
        .from('transactions')
        .insert([{
          type: txInput.type,
          customer_name: txInput.customer_name,
          credit_method: txInput.credit_method,
          credit_amount: txInput.credit_amount,
          debit_method: txInput.debit_method,
          debit_amount: txInput.debit_amount,
          fee_amount: txInput.fee_amount,
          notes: txInput.notes
        }])
        .select()
        .single();

      if (error) {
        console.error('Supabase createTransaction error:', error);
        throw error;
      }
      return data as Transaction;
    } else {
      // Local fallback logic (including balanced double-entry triggers)
      const balances = getLocalBalances();
      const txs = getLocalTransactions();

      const newTx: Transaction = {
        ...txInput,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString()
      };

      // Double-entry calculation:
      // Credit Method: Money coming in (Our pool increases)
      balances[txInput.credit_method] = Number((balances[txInput.credit_method] + txInput.credit_amount).toFixed(2));

      // Debit Method: Money going out (Our pool decreases)
      balances[txInput.debit_method] = Number((balances[txInput.debit_method] - txInput.debit_amount).toFixed(2));

      // Save transactions and updated balances
      txs.push(newTx);
      setLocalData('cf_transactions', txs);
      setLocalData('cf_wallet_balances', balances);

      return newTx;
    }
  },

  /**
   * Manually adjust a single wallet's balance (Admin Capitalization / Correction)
   */
  async adjustWalletBalance(method: PaymentMethod, amount: number, notes: string): Promise<WalletBalance> {
    const now = new Date().toISOString();
    
    if (isSupabaseConfigured && supabase) {
      // Direct update of the balance table
      const { data, error } = await supabase
        .from('wallet_balances')
        .update({ 
          current_balance: amount,
          updated_at: now
        })
        .eq('method', method)
        .select()
        .single();

      if (error) throw error;

      // Log this adjustment as a special transaction for auditability
      await supabase.from('transactions').insert([{
        type: 'INTERNAL_TRANSFER',
        customer_name: 'SYSTEM ADJUSTMENT',
        credit_method: method,
        credit_amount: amount >= 0 ? amount : 0,
        debit_method: method,
        debit_amount: amount < 0 ? Math.abs(amount) : 0,
        fee_amount: 0.00,
        notes: `Admin adjustment to set pool to $${amount.toFixed(2)}. Reason: ${notes}`
      }]);

      return data as WalletBalance;
    } else {
      // Local fallback
      const balances = getLocalBalances();
      const oldBal = balances[method];
      balances[method] = Number(amount.toFixed(2));
      setLocalData('cf_wallet_balances', balances);

      // Log this adjustment as a transaction in history
      const txs = getLocalTransactions();
      const change = amount - oldBal;

      const adjTx: Transaction = {
        id: crypto.randomUUID(),
        created_at: now,
        type: 'INTERNAL_TRANSFER',
        customer_name: 'SYSTEM ADJUSTMENT',
        credit_method: method,
        credit_amount: change >= 0 ? change : 0,
        debit_method: method,
        debit_amount: change < 0 ? Math.abs(change) : 0,
        fee_amount: 0.00,
        notes: `Admin balance adjustment. Set balance from $${oldBal.toFixed(2)} to $${amount.toFixed(2)}. Reason: ${notes}`
      };
      
      txs.push(adjTx);
      setLocalData('cf_transactions', txs);

      return {
        method,
        current_balance: amount,
        updated_at: now
      };
    }
  },

  /**
   * Fetch all Daily Closing snapshots
   */
  async getDailyClosingBalances(): Promise<DailyClosingBalance[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('daily_closing_balances')
        .select('*')
        .order('snapshot_date', { ascending: false });

      if (error) throw error;
      return data as DailyClosingBalance[];
    } else {
      const closings = getLocalClosingBalances();
      return closings.sort((a, b) => new Date(b.snapshot_date).getTime() - new Date(a.snapshot_date).getTime());
    }
  },

  /**
   * Take a daily close snapshot (Manual snap)
   */
  async takeDailyClosingSnapshot(dateString: string): Promise<DailyClosingBalance> {
    // Retrieve current wallet balances
    const balances = await this.getWalletBalances();
    const balanceMap = balances.reduce((acc, curr) => {
      acc[curr.method] = curr.current_balance;
      return acc;
    }, {} as Record<PaymentMethod, number>);

    const dp2p = balanceMap['DP2P'] || 0;
    const cryptoClose = balanceMap['USDT_CRYPTO'] || 0;
    const ecocash = balanceMap['ECOCASH'] || 0;
    const innbucks = balanceMap['INNBUCKS'] || 0;
    const cash = balanceMap['CASH'] || 0;

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('daily_closing_balances')
        .insert([{
          snapshot_date: dateString,
          dp2p_close: dp2p,
          crypto_close: cryptoClose,
          ecocash_close: ecocash,
          innbucks_close: innbucks,
          cash_close: cash
        }])
        .select()
        .single();

      if (error) {
        console.error('Supabase daily close error:', error);
        throw error;
      }
      return data as DailyClosingBalance;
    } else {
      // Local fallback
      const closings = getLocalClosingBalances();
      
      // Check if snapshot for this date already exists
      const existingIdx = closings.findIndex(c => c.snapshot_date === dateString);
      
      const newSnapshot: DailyClosingBalance = {
        id: crypto.randomUUID(),
        snapshot_date: dateString,
        dp2p_close: dp2p,
        crypto_close: cryptoClose,
        ecocash_close: ecocash,
        innbucks_close: innbucks,
        cash_close: cash,
        created_at: new Date().toISOString()
      };

      if (existingIdx !== -1) {
        // Overwrite if manually triggering again
        closings[existingIdx] = newSnapshot;
      } else {
        closings.push(newSnapshot);
      }

      setLocalData('cf_closing_balances', closings);
      return newSnapshot;
    }
  },

  /**
   * Wipe ALL data: transactions, balances, and closing snapshots
   */
  async clearAllData(): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await Promise.all([
        supabase.from('transactions').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('daily_closing_balances').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('wallet_balances').delete().neq('method', 'NONEXISTENT'),
      ]);
      // Re-insert zero balances
      const zeroRows = [
        { method: 'DP2P', current_balance: 0 },
        { method: 'USDT_CRYPTO', current_balance: 0 },
        { method: 'ECOCASH', current_balance: 0 },
        { method: 'INNBUCKS', current_balance: 0 },
        { method: 'CASH', current_balance: 0 },
      ];
      await supabase.from('wallet_balances').insert(zeroRows);
    } else {
      localStorage.removeItem('cf_transactions');
      localStorage.removeItem('cf_wallet_balances');
      localStorage.removeItem('cf_closing_balances');
    }
  }
};
