import React, { useState, useEffect } from 'react';
import { Copy, Check, FileText, ArrowLeftRight, ChevronRight, Plus, X, ShieldAlert, Clock } from 'lucide-react';
import { BankAccount, Transaction } from '../types';

interface AccountsViewProps {
  accounts: BankAccount[];
  transactions: Transaction[];
  userId?: string;
  onOpenTransfer: (fromAccId?: string) => void;
  onOpenStatement: () => void;
  onSelectTransaction: (tx: Transaction) => void;
  onAccountRequested?: () => void;
}

export const AccountsView: React.FC<AccountsViewProps> = ({
  accounts,
  transactions,
  userId = 'usr_danny',
  onOpenTransfer,
  onOpenStatement,
  onSelectTransaction,
  onAccountRequested
}) => {
  const hiddenAccountIds = new Set(['acc_5678', 'acc_9010', 'acc_3456', 'acc_1794023144204']);
  const visibleAccounts = accounts.filter(acc => !hiddenAccountIds.has(acc.id));

  const [selectedAccId, setSelectedAccId] = useState(visibleAccounts[0]?.id || '');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isNewAccModalOpen, setIsNewAccModalOpen] = useState(false);
  const [newAccName, setNewAccName] = useState('USAA Classic Checking');
  const [newAccType, setNewAccType] = useState<'checking' | 'savings'>('checking');
  const [newAccDeposit, setNewAccDeposit] = useState('500.00');
  const [requestNotice, setRequestNotice] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [submittingRequest, setSubmittingRequest] = useState(false);

  useEffect(() => {
    if (visibleAccounts.length > 0 && !visibleAccounts.some(a => a.id === selectedAccId)) {
      setSelectedAccId(visibleAccounts[0].id);
    }
  }, [accounts, selectedAccId]);

  const selectedAccount = visibleAccounts.find(a => a.id === selectedAccId) || visibleAccounts[0];
  const accountTxs = transactions.filter(t => t.accountId === (selectedAccount?.id || selectedAccId));

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleRequestNewAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRequest(true);
    setRequestError(null);
    try {
      const res = await fetch('/api/accounts/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          name: newAccName.trim() || (newAccType === 'savings' ? 'USAA Savings' : 'USAA Checking'),
          type: newAccType,
          initialDeposit: parseFloat(newAccDeposit) || 0
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit new account request.');
      setIsNewAccModalOpen(false);
      setRequestNotice(data.message || 'New account created and awaiting administrator approval.');
      if (data.account?.id) setSelectedAccId(data.account.id);
      onAccountRequested?.();
    } catch (err: any) {
      setRequestError(err.message || 'Failed to submit new account request.');
    } finally {
      setSubmittingRequest(false);
    }
  };

  const renderStatusBadge = (acc: BankAccount) => {
    if (acc.status === 'pending_approval') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
          <Clock className="w-3 h-3" /> Pending Admin Approval
        </span>
      );
    }
    if (acc.status === 'blocked' || acc.locked || acc.status === 'locked') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-100 text-red-700">
          <ShieldAlert className="w-3 h-3" /> Account Blocked
        </span>
      );
    }
    if (acc.transferBlocked) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
          Transfers Blocked
        </span>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102D4F]">All Accounts</h1>
          <p className="text-xs text-[#60758F]">Review your balances, routing numbers, and statements.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setRequestError(null);
              setIsNewAccModalOpen(true);
            }}
            className="px-4 py-2 bg-[#082F53] hover:bg-[#0c3c69] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Open New Account
          </button>
          <button
            onClick={() => onOpenTransfer(selectedAccId)}
            className="px-4 py-2 bg-[#1769C2] hover:bg-[#1258a3] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <ArrowLeftRight className="w-4 h-4" />
            Transfer Funds
          </button>
          <button
            onClick={onOpenStatement}
            className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <FileText className="w-4 h-4" />
            View Statements
          </button>
        </div>
      </div>

      {requestNotice && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center justify-between gap-2">
          <span>{requestNotice}</span>
          <button
            type="button"
            onClick={() => setRequestNotice(null)}
            className="text-amber-800 hover:text-amber-950 font-bold px-2 py-0.5"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Account Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {visibleAccounts.map(acc => {
          const isSelected = acc.id === selectedAccId;
          return (
            <div
              key={acc.id}
              onClick={() => setSelectedAccId(acc.id)}
              className={`p-4 rounded-xl border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-white border-[#1769C2] ring-2 ring-[#1769C2]/20 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <div className="text-xs font-bold text-[#102D4F] truncate">{acc.name}</div>
              </div>
              <div className="text-[11px] text-slate-500 font-mono mt-0.5">{acc.accountNumber}</div>
              <div className="text-lg font-extrabold text-[#102D4F] mt-2">
                ${(acc.type === 'checking' || acc.type === 'savings' ? (acc.availableBalance ?? acc.balance) : acc.balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] text-slate-400 capitalize">{acc.balanceLabel}</div>
              <div className="mt-1.5">{renderStatusBadge(acc)}</div>
            </div>
          );
        })}
      </div>

      {/* Selected Account Detail Panel */}
      {selectedAccount && (
        <div className="bg-white rounded-xl border border-[#E0E8F0] p-6 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-100 gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xl font-bold text-[#102D4F]">{selectedAccount.name}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-100 text-[#082F53]">
                  {selectedAccount.type}
                </span>
                {renderStatusBadge(selectedAccount)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {selectedAccount.status === 'pending_approval'
                  ? 'Awaiting administrator approval before this account can be activated.'
                  : 'Direct Deposit & ACH Routing Information'}
              </div>
            </div>

            {/* Direct Deposit & Routing Box */}
            <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px]">Routing Number (ACH):</span>
                <div className="flex items-center gap-1.5 font-mono font-bold text-[#102D4F]">
                  <span>{selectedAccount.routingNumber || '314074269'}</span>
                  <button
                    onClick={() => copyToClipboard(selectedAccount.routingNumber || '314074269', 'routing')}
                    className="p-1 text-slate-400 hover:text-slate-700"
                    title="Copy routing number"
                  >
                    {copiedField === 'routing' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="border-l border-slate-200 pl-4">
                <span className="text-slate-500 block text-[10px]">Account Number:</span>
                <div className="flex items-center gap-1.5 font-mono font-bold text-[#102D4F]">
                  <span>{selectedAccount.fullAccountNumber || '2109841234'}</span>
                  <button
                    onClick={() => copyToClipboard(selectedAccount.fullAccountNumber || '2109841234', 'account')}
                    className="p-1 text-slate-400 hover:text-slate-700"
                    title="Copy account number"
                  >
                    {copiedField === 'account' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {selectedAccount.interestRate && (
                <div className="border-l border-slate-200 pl-4">
                  <span className="text-slate-500 block text-[10px]">APY Rate:</span>
                  <span className="font-bold text-emerald-700">{selectedAccount.interestRate}</span>
                </div>
              )}
            </div>
          </div>

          {/* Account Activity Table */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-bold text-[#102D4F]">Account Transaction History</h3>
              <span className="text-xs text-slate-500">{accountTxs.length} simulated transactions</span>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100">
              {accountTxs.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No recorded transactions for this account.
                </div>
              ) : (
                accountTxs.map(tx => (
                  <div
                    key={tx.id}
                    onClick={() => onSelectTransaction(tx)}
                    className="p-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-3">
                      <div className="w-20 text-xs text-slate-500 shrink-0">{tx.date}</div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-[#102D4F] truncate">{tx.description}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                              tx.status === 'completed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : tx.status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : tx.status === 'reversed'
                                ? 'bg-slate-200 text-slate-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">{tx.reference}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          tx.status === 'failed'
                            ? 'text-red-700'
                            : tx.status === 'pending'
                            ? 'text-amber-700'
                            : tx.amount > 0
                            ? 'text-[#16803D]'
                            : 'text-[#102D4F]'
                        }`}
                      >
                        {tx.amount > 0 ? '+' : '-'}${Math.abs(tx.amount).toFixed(2)}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-300" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {isNewAccModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-5 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-[#102D4F]">Open New Bank Account</h3>
              <button
                type="button"
                onClick={() => setIsNewAccModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {requestError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                {requestError}
              </div>
            )}

            <form onSubmit={handleRequestNewAccount} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#102D4F] mb-1">Account Nickname / Title</label>
                <input
                  type="text"
                  required
                  value={newAccName}
                  onChange={(e) => setNewAccName(e.target.value)}
                  placeholder="e.g. USAA Classic Checking"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#102D4F] mb-1">Account Type</label>
                  <select
                    value={newAccType}
                    onChange={(e) => setNewAccType(e.target.value as 'checking' | 'savings')}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                  >
                    <option value="checking">Checking</option>
                    <option value="savings">Savings</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#102D4F] mb-1">Initial Deposit ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newAccDeposit}
                    onChange={(e) => setNewAccDeposit(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px]">
                New accounts require administrator approval in the Admin Portal before they become active for transfers and payments.
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewAccModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRequest}
                  className="px-4 py-1.5 bg-[#082F53] hover:bg-[#103E6B] text-white font-semibold text-xs rounded-lg disabled:opacity-60"
                >
                  {submittingRequest ? 'Submitting...' : 'Submit Account Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

