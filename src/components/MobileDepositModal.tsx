import React, { useState, useEffect } from 'react';
import { X, Camera, CheckCircle2, AlertCircle, RefreshCw, UploadCloud } from 'lucide-react';
import { BankAccount, Transaction } from '../types';

interface MobileDepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: BankAccount[];
  onDepositSuccess: (result?: {
    updatedAccounts?: BankAccount[];
    updatedTransactions?: Transaction[];
    newTransaction?: Transaction;
  }) => void;
}

export const MobileDepositModal: React.FC<MobileDepositModalProps> = ({
  isOpen,
  onClose,
  accounts,
  onDepositSuccess
}) => {
  const [toAccountId, setToAccountId] = useState(accounts[0]?.id || '');
  const [amount, setAmount] = useState('350.00');
  const [checkNumber, setCheckNumber] = useState('4819');
  const [hasFrontCaptured, setHasFrontCaptured] = useState(true);
  const [hasBackCaptured, setHasBackCaptured] = useState(true);
  const [step, setStep] = useState<'capture' | 'review' | 'success'>('capture');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refCode, setRefCode] = useState('');

  useEffect(() => {
    if (
      isOpen &&
      accounts.length > 0 &&
      !accounts.some(a => a.id === toAccountId && (a.type === 'checking' || a.type === 'savings'))
    ) {
      const eligible = accounts.find(a => a.type === 'checking' || a.type === 'savings') || accounts[0];
      setToAccountId(eligible.id);
    }
  }, [isOpen, accounts, toAccountId]);

  if (!isOpen) return null;

  const toAccount = accounts.find(a => a.id === toAccountId) || accounts[0];
  const numAmount = parseFloat(amount);

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid check amount.');
      return;
    }
    if (!hasFrontCaptured || !hasBackCaptured) {
      setError('Both front and back images of the check are required.');
      return;
    }
    setError(null);
    setStep('review');
  };

  const handleProcessDeposit = async () => {
    if (!toAccount) {
      setError('No eligible deposit account found.');
      return;
    }
    setScanning(true);
    setError(null);
    try {
      const response = await fetch('/api/deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toAccountId: toAccount.id,
          amount: numAmount,
          checkNumber: checkNumber || '4819'
        })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit check deposit');
      }
      setRefCode(data.reference || `DEP-${Date.now().toString().slice(-6)}`);
      onDepositSuccess({
        updatedAccounts: Array.isArray(data.accounts) ? data.accounts : undefined,
        updatedTransactions: Array.isArray(data.transactions) ? data.transactions : undefined,
        newTransaction: data.transaction
      });
      setStep('success');
    } catch (err: any) {
      setError(err.message || 'Deposit capture failed.');
    } finally {
      setScanning(false);
    }
  };

  const resetAndClose = () => {
    setStep('capture');
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-[#E0E8F0]">
        <div className="bg-[#082F53] px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-200" />
            <h3 className="text-lg font-bold">USAA Mobile Deposit®</h3>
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

          {step === 'capture' && (
            <form onSubmit={handleReview} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#102D4F] mb-1">Deposit To</label>
                <select
                  value={toAccountId}
                  onChange={(e) => setToAccountId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {accounts.filter(a => a.type === 'checking' || a.type === 'savings').map(acc => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.accountNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#102D4F] mb-1">Check Amount ($)</label>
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
                  <label className="block text-xs font-semibold text-[#102D4F] mb-1">Check Number</label>
                  <input
                    type="text"
                    value={checkNumber}
                    onChange={(e) => setCheckNumber(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              {/* Sample Check Image Simulators */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#102D4F]">Simulated Check Photos</div>

                {/* Front of check preview */}
                <div className="border-2 border-dashed border-blue-300 bg-blue-50/50 rounded-lg p-3 text-center">
                  <div className="h-20 bg-amber-50/80 border border-amber-200 rounded p-2 flex flex-col justify-between font-mono text-[10px] text-slate-800 shadow-inner">
                    <div className="flex justify-between items-start">
                      <span className="font-bold">JOHN SMITH CORP<br /><span className="text-[8px] text-slate-500">PAYROLL ACCOUNT</span></span>
                      <span className="font-bold">CHECK #{checkNumber}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs font-bold text-blue-950">
                      <span>PAY: Danny Vance</span>
                      <span className="bg-white px-2 py-0.5 border border-slate-300">${amount}</span>
                    </div>
                    <div className="text-[8px] text-slate-400 tracking-widest text-left">
                      ⑆021000021⑆ 8829104829⑈ {checkNumber}
                    </div>
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-700 font-medium flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Front check image captured & verified
                  </div>
                </div>

                {/* Back of check preview */}
                <div className="border-2 border-dashed border-blue-300 bg-blue-50/50 rounded-lg p-3 text-center">
                  <div className="h-16 bg-slate-100 border border-slate-300 rounded p-2 flex flex-col justify-center items-center text-[10px] text-slate-600 font-mono">
                    <div className="text-emerald-700 font-bold">Endorsement: "For USAA Mobile Deposit Only"</div>
                    <div className="italic text-slate-500 mt-0.5">Signature: Danny Vance</div>
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-700 font-medium flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Back endorsement verified
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button type="button" onClick={resetAndClose} className="px-4 py-2 text-sm text-slate-600">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#1769C2] hover:bg-[#1258a3] rounded-lg shadow-sm"
                >
                  Verify Check
                </button>
              </div>
            </form>
          )}

          {step === 'review' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-100 space-y-2 text-xs">
                <div className="font-bold text-sm text-[#082F53]">Confirm Check Deposit</div>
                <div className="flex justify-between py-1 border-b border-blue-100">
                  <span className="text-slate-500">Deposit Account:</span>
                  <span className="font-semibold">{toAccount?.name || 'Deposit Account'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-blue-100">
                  <span className="text-slate-500">Deposit Amount:</span>
                  <span className="font-bold text-base text-[#16803D]">${numAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Funds Availability:</span>
                  <span className="font-semibold text-emerald-700">Immediate ($200.00), Remainder Next Day</span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button type="button" disabled={scanning} onClick={() => setStep('capture')} className="px-4 py-2 text-sm text-slate-600">
                  Back
                </button>
                <button
                  type="button"
                  disabled={scanning}
                  onClick={handleProcessDeposit}
                  className="px-6 py-2 text-sm font-semibold text-white bg-[#16803D] hover:bg-[#136b33] rounded-lg shadow-sm flex items-center gap-2"
                >
                  {scanning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Scanning MICR & Depositing...
                    </>
                  ) : (
                    'Deposit Check Now'
                  )}
                </button>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="text-center space-y-4 py-2">
              <div className="w-14 h-14 bg-green-100 text-[#16803D] rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-lg font-bold text-[#102D4F]">Check Accepted!</h4>
              <p className="text-xs text-slate-500">
                ${numAmount.toFixed(2)} has been credited to {toAccount?.name || 'your account'}.
              </p>
              <div className="p-3 bg-slate-50 rounded-lg text-xs font-mono text-slate-700">
                Deposit Ref: {refCode}
              </div>
              <button
                onClick={resetAndClose}
                className="w-full py-2.5 bg-[#082F53] text-white font-semibold text-sm rounded-lg"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
