import React from 'react';
import { X, Printer, ShieldAlert, CheckCircle2, ArrowDownLeft, ArrowUpRight, Clock, XCircle, RotateCcw } from 'lucide-react';
import { Transaction } from '../types';

interface TransactionDetailModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  onDispute: (tx: Transaction) => void;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  transaction,
  onClose,
  onDispute
}) => {
  if (!transaction) return null;

  const isPositive = transaction.amount > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden border border-[#E0E8F0]">
        {/* Header */}
        <div className="bg-[#082F53] px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isPositive ? (
              <ArrowDownLeft className="w-5 h-5 text-emerald-400" />
            ) : (
              <ArrowUpRight className="w-5 h-5 text-slate-300" />
            )}
            <h3 className="text-base font-bold">Transaction Details</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-300 hover:text-white rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="text-center py-2 border-b border-slate-100">
            <div className={`text-2xl font-black ${isPositive ? 'text-[#16803D]' : 'text-[#102D4F]'}`}>
              {isPositive ? '+' : '-'}${Math.abs(transaction.amount).toFixed(2)}
            </div>
            <div className="text-sm font-semibold text-[#102D4F] mt-1">
              {transaction.description}
            </div>
            <div className="text-xs text-[#60758F] mt-0.5">
              {transaction.merchant}
            </div>
          </div>

          <div className="text-xs space-y-2.5 text-slate-700">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Posting Date</span>
              <span className="font-medium">{transaction.date}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Status</span>
              <span
                className={`inline-flex items-center gap-1 font-semibold capitalize ${
                  transaction.status === 'completed'
                    ? 'text-emerald-700'
                    : transaction.status === 'pending'
                    ? 'text-amber-700'
                    : transaction.status === 'reversed'
                    ? 'text-slate-700'
                    : 'text-red-700'
                }`}
              >
                {transaction.status === 'completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                {transaction.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                {transaction.status === 'reversed' && <RotateCcw className="w-3.5 h-3.5" />}
                {(transaction.status === 'failed' || transaction.status === 'cancelled') && (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                {transaction.status}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Category</span>
              <span className="font-medium">{transaction.category}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Reference Number</span>
              <span className="font-mono text-slate-900 font-semibold">{transaction.reference}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Payment Channel</span>
              <span>USAA Secure Electronic Payment</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-500">
            <strong>USAA Guarantee:</strong> Zero Liability protection applies to unauthorized simulated transactions.
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              onClick={() => window.print()}
              className="flex-1 py-2 px-3 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
            <button
              onClick={() => onDispute(transaction)}
              className="flex-1 py-2 px-3 border border-red-200 text-red-600 rounded-lg text-xs font-semibold hover:bg-red-50 flex items-center justify-center gap-1.5"
            >
              <ShieldAlert className="w-4 h-4" />
              Dispute Charge
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
