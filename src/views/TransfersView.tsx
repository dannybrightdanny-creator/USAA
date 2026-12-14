import React, { useState } from 'react';
import { ArrowLeftRight, Clock, ShieldCheck, UserCheck, ChevronRight } from 'lucide-react';
import { BankAccount, Transaction } from '../types';

interface TransfersViewProps {
  accounts: BankAccount[];
  transactions: Transaction[];
  onOpenTransferModal: () => void;
  onOpenZelleModal: () => void;
  onSelectTransaction: (tx: Transaction) => void;
}

export const TransfersView: React.FC<TransfersViewProps> = ({
  transactions,
  onOpenTransferModal,
  onOpenZelleModal,
  onSelectTransaction
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'pending' | 'failed'>('all');

  const transferAndPaymentTxs = transactions.filter(
    (t) => t.category === 'Transfer' || t.category === 'Bill Payment' || t.category === 'Payment'
  );

  const filteredHistory = transferAndPaymentTxs.filter((t) => {
    if (statusFilter === 'all') return true;
    return t.status === statusFilter;
  });

  const getStatusBadgeClass = (status: Transaction['status']) => {
    if (status === 'completed') return 'bg-emerald-100 text-emerald-800';
    if (status === 'pending') return 'bg-amber-100 text-amber-800';
    if (status === 'reversed') return 'bg-slate-200 text-slate-700';
    return 'bg-red-100 text-red-700';
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102D4F]">Transfers & Payments</h1>
          <p className="text-xs text-[#60758F]">Move money between accounts, send with Zelle®, or review your payment history.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenTransferModal}
            className="px-4 py-2 bg-[#1769C2] hover:bg-[#1258a3] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <ArrowLeftRight className="w-4 h-4" />
            New Transfer
          </button>
          <button
            onClick={onOpenZelleModal}
            className="px-4 py-2 bg-[#082F53] hover:bg-[#0c3c69] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <UserCheck className="w-4 h-4" />
            Send with Zelle®
          </button>
        </div>
      </div>

      {/* Transfer Methods Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#E0E8F0] shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1769C2] flex items-center justify-center mb-3">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#102D4F]">Internal &amp; External Transfer</h3>
            <p className="text-xs text-slate-500 mt-1">
              Move funds between your USAA accounts, send to any external bank, or pay down balances.
            </p>
          </div>
          <button
            onClick={onOpenTransferModal}
            className="mt-4 text-xs font-bold text-[#1769C2] hover:underline text-left"
          >
            Start a Transfer →
          </button>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E0E8F0] shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center mb-3">
              <UserCheck className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#102D4F]">Zelle® Person-to-Person</h3>
            <p className="text-xs text-slate-500 mt-1">
              Send and receive simulated funds with family and friends using only a mobile phone number or email.
            </p>
          </div>
          <button
            onClick={onOpenZelleModal}
            className="mt-4 text-xs font-bold text-purple-700 hover:underline text-left"
          >
            Send Money with Zelle® →
          </button>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E0E8F0] shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#102D4F]">Immediate or Standard ACH</h3>
            <p className="text-xs text-slate-500 mt-1">
              Choose immediate completion or standard 1–3 business day ACH processing with full tracking.
            </p>
          </div>
          <button
            onClick={onOpenTransferModal}
            className="mt-4 text-xs font-bold text-emerald-700 hover:underline text-left"
          >
            Schedule Transfer →
          </button>
        </div>
      </div>

      {/* Payment & Transfer History */}
      <div className="bg-white rounded-xl border border-[#E0E8F0] shadow-xs overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#102D4F]">Payment &amp; Transfer History</h3>
            <p className="text-[11px] text-slate-500">
              Includes completed, pending, and failed transfers. Completed and pending transactions are deducted from your available balance.
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold self-start sm:self-auto">
            {(['all', 'completed', 'pending', 'failed'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1 rounded-md capitalize transition-colors ${
                  statusFilter === tab
                    ? 'bg-white text-[#102D4F] shadow-xs'
                    : 'text-slate-600 hover:text-[#102D4F]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[#102D4F] font-bold">
                <th className="py-2.5 pl-5 pr-3 whitespace-nowrap">Date</th>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Reference</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No {statusFilter === 'all' ? '' : `${statusFilter} `}transfers or payments recorded yet.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => onSelectTransaction(tx)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors group"
                  >
                    <td className="py-3 pl-5 pr-3 text-slate-500 whitespace-nowrap tabular-nums">
                      {tx.date}
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#102D4F] group-hover:text-[#1769C2]">
                      {tx.description}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {tx.reference}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${getStatusBadgeClass(
                          tx.status
                        )}`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap tabular-nums">
                      <span
                        className={`font-bold inline-flex items-center gap-1 ${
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
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#1769C2]" />
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Wire & ACH Details */}
      <div className="bg-white rounded-xl border border-[#E0E8F0] p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-[#102D4F] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#1769C2]" />
          USAA Federal Savings Bank Wire Transfer &amp; Direct Deposit Instructions
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
            <div className="font-semibold text-[#102D4F]">Domestic Wire Transfers</div>
            <div>Bank Name: USAA Federal Savings Bank</div>
            <div>ABA Routing Transit Number: 314074269</div>
            <div>SWIFT / BIC Code: USAAUS33</div>
            <div>City / State: San Antonio, Texas</div>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
            <div className="font-semibold text-[#102D4F]">ACH Direct Deposit</div>
            <div>Account Type: Checking or Savings</div>
            <div>USAA Routing Number: 314074269</div>
            <div>Reference Member ID: Danny Vance (#884-9102-12)</div>
            <div>Funds Availability: Up to 2 days early with Early Direct Deposit</div>
          </div>
        </div>
      </div>
    </div>
  );
};
