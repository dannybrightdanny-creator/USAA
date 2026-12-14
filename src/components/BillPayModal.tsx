import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, AlertCircle, Building, ShieldCheck } from 'lucide-react';
import { BankAccount, Transaction } from '../types';

interface BillPayModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: BankAccount[];
  onBillPaySuccess: (result?: {
    updatedAccounts?: BankAccount[];
    updatedTransactions?: Transaction[];
    newTransaction?: Transaction;
  }) => void;
}

export const BillPayModal: React.FC<BillPayModalProps> = ({
  isOpen,
  onClose,
  accounts,
  onBillPaySuccess
}) => {
  const [payee, setPayee] = useState('CPS Energy (San Antonio Electric)');
  const [customPayee, setCustomPayee] = useState('');
  const [fromAccountId, setFromAccountId] = useState(accounts[0]?.id || '');
  const [amount, setAmount] = useState('145.20');
  const [dueDate, setDueDate] = useState('2026-11-05');
  const [accountNumber, setAccountNumber] = useState('99281-40291');
  const [step, setStep] = useState<'input' | 'confirm' | 'success'>('input');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receiptCode, setReceiptCode] = useState('');

  useEffect(() => {
    if (isOpen && accounts.length > 0 && !accounts.some(a => a.id === fromAccountId && a.type !== 'loan')) {
      const eligible = accounts.find(a => a.type !== 'loan') || accounts[0];
      setFromAccountId(eligible.id);
    }
  }, [isOpen, accounts, fromAccountId]);

  if (!isOpen) return null;

  const standardPayees = [
    { name: 'CPS Energy (San Antonio Electric)', typical: '145.20', acct: '99281-40291' },
    { name: 'AT&T Mobility & Fiber', typical: '85.00', acct: '44102-88192' },
    { name: 'San Antonio Water System (SAWS)', typical: '62.40', acct: '10928-33918' },
    { name: 'USAA Insurance Premium', typical: '185.00', acct: 'USAA-POL-4491' },
    { name: 'Other Payee (Enter Custom)', typical: '50.00', acct: '' },
  ];

  const effectivePayee = payee === 'Other Payee (Enter Custom)' ? (customPayee || 'Custom Payee') : payee;
  const fromAccount = accounts.find(a => a.id === fromAccountId) || accounts[0];
  const numAmount = parseFloat(amount);

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please specify a payment amount greater than $0.00');
      return;
    }
    const availableBal = fromAccount
      ? (fromAccount.type === 'credit' ? fromAccount.balance : (fromAccount.availableBalance ?? fromAccount.balance))
      : 0;
    if (fromAccount && fromAccount.type !== 'credit' && numAmount > availableBal) {
      setError(`Insufficient funds in ${fromAccount.name}. Available balance: $${availableBal.toFixed(2)}`);
      return;
    }
    setStep('confirm');
  };

  const handlePay = async () => {
    if (!fromAccount) {
      setError('No eligible source account found.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/billpay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromAccountId: fromAccount.id,
          payeeName: effectivePayee,
          amount: numAmount,
          scheduledDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          accountNumber
        })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit bill payment');
      }
      setReceiptCode(data.reference || `BP-${Date.now().toString().slice(-6)}`);
      onBillPaySuccess({
        updatedAccounts: Array.isArray(data.accounts) ? data.accounts : undefined,
        updatedTransactions: Array.isArray(data.transactions) ? data.transactions : undefined,
        newTransaction: data.transaction
      });
      setStep('success');
    } catch (err: any) {
      setError(err.message || 'Payment error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    setStep('input');
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-[#E0E8F0]">
        <div className="bg-[#082F53] px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building className="w-5 h-5 text-blue-200" />
            <h3 className="text-lg font-bold">Pay a Bill</h3>
          </div>
          <button onClick={resetAndClose} className="p-1 text-slate-300 hover:text-white rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {step === 'input' && (
            <form onSubmit={handleReview} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#102D4F] mb-1">Select Payee / Biller</label>
                <select
                  value={payee}
                  onChange={(e) => {
                    setPayee(e.target.value);
                    const found = standardPayees.find(p => p.name === e.target.value);
                    if (found && found.acct) {
                      setAccountNumber(found.acct);
                      setAmount(found.typical);
                    }
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
                >
                  {standardPayees.map(p => (
                    <option key={p.name} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              {payee === 'Other Payee (Enter Custom)' && (
                <div>
                  <label className="block text-xs font-semibold text-[#102D4F] mb-1">Custom Payee Name</label>
                  <input
                    type="text"
                    value={customPayee}
                    onChange={(e) => setCustomPayee(e.target.value)}
                    placeholder="e.g. City Gym, Landlord, Medical Clinic"
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#102D4F] mb-1">Pay From Account</label>
                <select
                  value={fromAccountId}
                  onChange={(e) => setFromAccountId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {accounts.filter(a => a.type !== 'loan').map(acc => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.accountNumber}) - Available: ${(acc.type === 'credit' ? acc.balance : (acc.availableBalance ?? acc.balance)).toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#102D4F] mb-1">Payment Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102D4F] mb-1">Send On Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102D4F] mb-1">Biller Account #</label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#1769C2] hover:bg-[#1258a3] rounded-lg transition-colors shadow-sm"
                >
                  Review Payment
                </button>
              </div>
            </form>
          )}

          {step === 'confirm' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-100 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-sm text-[#082F53]">
                  <ShieldCheck className="w-5 h-5 text-[#1769C2]" />
                  <span>Confirm Simulated Bill Payment</span>
                </div>
                <div className="flex justify-between py-1 border-b border-blue-100">
                  <span className="text-slate-500">Payee:</span>
                  <span className="font-semibold">{effectivePayee}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-blue-100">
                  <span className="text-slate-500">From:</span>
                  <span className="font-semibold">{fromAccount?.name || 'Source Account'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-blue-100">
                  <span className="text-slate-500">Amount:</span>
                  <span className="font-bold text-[#16803D]">${numAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Biller Account:</span>
                  <span className="font-mono">{accountNumber}</span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setStep('input')}
                  className="px-4 py-2 text-sm text-slate-600"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handlePay}
                  className="px-6 py-2 text-sm font-semibold text-white bg-[#16803D] hover:bg-[#136b33] rounded-lg shadow-sm"
                >
                  {loading ? 'Processing Payment...' : 'Authorize & Pay Bill'}
                </button>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="text-center space-y-4 py-2">
              <div className="w-14 h-14 bg-green-100 text-[#16803D] rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-lg font-bold text-[#102D4F]">Payment Scheduled!</h4>
              <p className="text-xs text-slate-500">
                Your payment to {effectivePayee} for ${numAmount.toFixed(2)} has been recorded.
              </p>
              <div className="p-3 bg-slate-50 rounded-lg text-xs font-mono text-slate-700">
                Ref Code: {receiptCode}
              </div>
              <button
                onClick={resetAndClose}
                className="w-full py-2.5 bg-[#082F53] text-white font-semibold text-sm rounded-lg"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
