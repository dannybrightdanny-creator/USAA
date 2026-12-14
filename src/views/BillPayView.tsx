import React from 'react';
import { FileText, Plus, ChevronRight } from 'lucide-react';
import { BankAccount, Transaction } from '../types';

interface BillPayViewProps {
  accounts: BankAccount[];
  transactions?: Transaction[];
  onOpenBillPayModal: () => void;
  onSelectTransaction?: (tx: Transaction) => void;
}

export const BillPayView: React.FC<BillPayViewProps> = ({
  transactions = [],
  onOpenBillPayModal,
  onSelectTransaction
}) => {
  const bills = [
    { id: 'b_1', name: 'CPS Energy (San Antonio Electric)', due: 'Nov 05, 2026', amount: 145.20, status: 'Scheduled AutoPay', category: 'Utilities' },
    { id: 'b_2', name: 'AT&T Mobility & Fiber', due: 'Nov 12, 2026', amount: 85.00, status: 'Pending Review', category: 'Telecommunications' },
    { id: 'b_3', name: 'San Antonio Water System (SAWS)', due: 'Nov 18, 2026', amount: 62.40, status: 'Scheduled', category: 'Water & Waste' },
    { id: 'b_4', name: 'USAA Property & Casualty Insurance', due: 'Nov 24, 2026', amount: 185.00, status: 'AutoPay Active', category: 'Insurance' },
  ];

  const paymentHistory = transactions.filter(
    (t) => t.category === 'Transfer' || t.category === 'Bill Payment' || t.category === 'Payment'
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102D4F]">USAA Bill Pay</h1>
          <p className="text-xs text-[#60758F]">Manage billers, pay utilities, and track simulated payment schedules with zero fees.</p>
        </div>
        <button
          onClick={onOpenBillPayModal}
          className="px-4 py-2 bg-[#1769C2] hover:bg-[#1258a3] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          Pay a Bill
        </button>
      </div>

      {/* Bill Pay Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500">Upcoming Bills Due This Month</div>
          <div className="text-xl font-bold text-[#102D4F] mt-1">$477.60</div>
          <div className="text-[10px] text-slate-400 mt-0.5">4 scheduled payments</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500">AutoPay Status</div>
          <div className="text-xl font-bold text-emerald-700 mt-1">Active (3 Billers)</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Deducted from USAA Checking</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500">On-Time Payment Guarantee</div>
          <div className="text-xl font-bold text-[#1769C2] mt-1">100% Protected</div>
          <div className="text-[10px] text-slate-400 mt-0.5">No late fees guaranteed</div>
        </div>
      </div>

      {/* Payee Table */}
      <div className="bg-white rounded-xl border border-[#E0E8F0] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-sm font-bold text-[#102D4F]">Scheduled &amp; Registered Billers</h3>
          <button
            onClick={onOpenBillPayModal}
            className="text-xs font-semibold text-[#1769C2] hover:underline"
          >
            + Add New Payee
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {bills.map(b => (
            <div key={b.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#082F53] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#102D4F]">{b.name}</div>
                  <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                    <span>Due: {b.due}</span>
                    <span>·</span>
                    <span>{b.category}</span>
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="text-sm font-bold text-[#102D4F]">${b.amount.toFixed(2)}</div>
                <div className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full inline-block mt-0.5">
                  {b.status}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Payment History */}
      <div className="bg-white rounded-xl border border-[#E0E8F0] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-sm font-bold text-[#102D4F]">Payment History</h3>
          <span className="text-xs text-slate-500">{paymentHistory.length} recorded entries</span>
        </div>

        <div className="divide-y divide-slate-100">
          {paymentHistory.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No completed, pending, or failed payments recorded yet.
            </div>
          ) : (
            paymentHistory.map((tx) => (
              <div
                key={tx.id}
                onClick={() => onSelectTransaction?.(tx)}
                className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer group"
              >
                <div className="min-w-0 pr-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-[#102D4F] group-hover:text-[#1769C2]">
                      {tx.description}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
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
                  <div className="text-xs text-slate-400 mt-0.5 font-mono">
                    {tx.date} · {tx.reference}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-sm font-bold tabular-nums ${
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
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#1769C2]" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
