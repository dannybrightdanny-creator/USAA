import React, { useState } from 'react';
import { Car, DollarSign, Calendar, TrendingDown, CheckCircle2 } from 'lucide-react';
import { BankAccount } from '../types';

interface LoansViewProps {
  loan: BankAccount | undefined;
  onMakePayment: () => void;
}

export const LoansView: React.FC<LoansViewProps> = ({ loan, onMakePayment }) => {
  const [extraPayment, setExtraPayment] = useState('100');

  if (!loan) return <div>No loan account found.</div>;

  const originalPrincipal = loan.originalAmount || 25000;
  const currentBalance = loan.balance;
  const paidOffPct = Math.round(((originalPrincipal - currentBalance) / originalPrincipal) * 100);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102D4F]">USAA Auto Loan</h1>
          <p className="text-xs text-[#60758F]">Track loan amortization, calculate early payoff savings, or submit payment.</p>
        </div>
        <button
          onClick={onMakePayment}
          className="px-4 py-2 bg-[#1769C2] hover:bg-[#1258a3] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <DollarSign className="w-4 h-4" />
          Make Loan Payment
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500">Current Outstanding Balance</div>
          <div className="text-2xl font-extrabold text-[#102D4F] mt-1">${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          <div className="text-[10px] text-slate-400 mt-0.5 font-mono">{loan.accountNumber}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500">Monthly Installment</div>
          <div className="text-2xl font-extrabold text-[#102D4F] mt-1">${loan.monthlyPayment || '428.15'}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Due: {loan.nextDueDate || 'Nov 20, 2026'}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500">Fixed Interest Rate</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">{loan.interestRate || '4.89% APR'}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Military Discount Applied</div>
        </div>
      </div>

      {/* Loan Payoff Progress */}
      <div className="bg-white rounded-xl border border-[#E0E8F0] p-6 shadow-xs space-y-4">
        <div className="flex justify-between items-baseline">
          <h3 className="text-sm font-bold text-[#102D4F]">Principal Payoff Progress</h3>
          <span className="text-xs font-bold text-[#1769C2]">{paidOffPct}% Paid Off</span>
        </div>
        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-600 rounded-full transition-all duration-500"
            style={{ width: `${paidOffPct}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-slate-500">
          <span>${(originalPrincipal - currentBalance).toFixed(2)} paid</span>
          <span>Original: ${originalPrincipal.toFixed(2)}</span>
        </div>
      </div>

      {/* Early Payoff Calculator */}
      <div className="bg-white rounded-xl border border-[#E0E8F0] p-6 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-[#102D4F] flex items-center gap-2">
          <TrendingDown className="w-4 h-4 text-emerald-600" />
          Early Payoff & Interest Savings Calculator
        </h3>
        <p className="text-xs text-slate-600">
          See how adding an extra simulated principal payment reduces your total interest and shortens loan tenure:
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-700 font-medium">Extra Principal:</span>
            <input
              type="number"
              value={extraPayment}
              onChange={(e) => setExtraPayment(e.target.value)}
              className="w-24 px-2 py-1 text-xs border border-slate-300 rounded font-bold"
            />
          </div>
          <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
            Estimated interest saved: ~${(parseFloat(extraPayment || '0') * 4.2).toFixed(2)} · Pay off 7 months earlier!
          </div>
        </div>
      </div>
    </div>
  );
};
