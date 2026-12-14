import React, { useState } from 'react';
import { CreditCard, Lock, Unlock, ShieldCheck, Award, Calendar, DollarSign, AlertCircle } from 'lucide-react';
import { BankAccount } from '../types';

interface CreditCardsViewProps {
  creditCard: BankAccount | undefined;
  onOpenManageModal: () => void;
  onOpenPayCard: () => void;
}

export const CreditCardsView: React.FC<CreditCardsViewProps> = ({
  creditCard,
  onOpenManageModal,
  onOpenPayCard
}) => {
  if (!creditCard) return <div>No credit card found.</div>;

  const availableCredit = (creditCard.creditLimit || 15000) - creditCard.balance;
  const utilizationPct = Math.round((creditCard.balance / (creditCard.creditLimit || 15000)) * 100);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102D4F]">USAA Credit Cards</h1>
          <p className="text-xs text-[#60758F]">Manage your card, redeem reward points, and adjust security controls.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenPayCard}
            className="px-4 py-2 bg-[#1769C2] hover:bg-[#1258a3] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <DollarSign className="w-4 h-4" />
            Make a Payment
          </button>
          <button
            onClick={onOpenManageModal}
            className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            Card Security Controls
          </button>
        </div>
      </div>

      {/* Card Info Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left card representation */}
        <div className="lg:col-span-5 space-y-4">
          <div className="relative h-48 rounded-xl bg-gradient-to-tr from-[#062440] via-[#09355E] to-[#124C82] p-5 text-white shadow-xl flex flex-col justify-between overflow-hidden border border-white/20">
            <div className="flex justify-between items-start">
              <span className="font-bold tracking-wider text-sm">USAA Federal Savings Bank</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${creditCard.locked ? 'bg-red-500/80 text-white' : 'bg-emerald-500/80 text-white'}`}>
                {creditCard.locked ? 'LOCKED' : 'ACTIVE'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-8 rounded bg-amber-300/80 border border-amber-400 flex items-center justify-center text-[9px] font-mono font-bold text-amber-900 shadow-inner">
                CHIP
              </div>
              <span className="text-xs text-blue-200">USAA PayWave )))</span>
            </div>

            <div>
              <div className="font-mono text-base tracking-widest text-slate-100">
                •••• •••• •••• {creditCard.accountNumber.replace(/[^0-9]/g, '') || '9010'}
              </div>
              <div className="flex justify-between items-end mt-2 text-xs">
                <span className="font-medium tracking-wide uppercase">Danny Vance</span>
                <span className="font-bold text-sm tracking-wider text-blue-200">VISA SIGNATURE</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Current Balance:</span>
              <span className="font-bold text-[#102D4F]">${creditCard.balance.toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Available Credit:</span>
              <span className="font-bold text-emerald-700">${availableCredit.toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Total Credit Limit:</span>
              <span className="font-semibold text-slate-700">${(creditCard.creditLimit || 15000).toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Next Payment Due:</span>
              <span className="font-semibold text-[#102D4F]">{creditCard.dueDate || 'Nov 15, 2026'} (Min: ${creditCard.minimumPayment || 35}.00)</span>
            </div>
          </div>
        </div>

        {/* Right card features & rewards */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-xl border border-[#E0E8F0] p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-[#102D4F]">Credit Utilization Ratio</h3>
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-500">{utilizationPct}% Utilized</span>
                <span className="font-semibold text-emerald-700">Excellent Credit Standing</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1769C2] rounded-full transition-all duration-500"
                  style={{ width: `${utilizationPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#E0E8F0] p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#102D4F]">USAA Cash Rewards Program</h3>
                <p className="text-xs text-slate-500">Earn unlimited 1.5% cash back on every simulated purchase.</p>
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-[#102D4F] text-sm">18,450 Points</div>
                <div className="text-slate-500 text-[10px]">Cash Redemption Value: $184.50</div>
              </div>
              <button
                onClick={onOpenManageModal}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg transition-colors"
              >
                Redeem Rewards
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
