import React from 'react';
import { X, Printer, Download, ShieldCheck } from 'lucide-react';
import { BankAccount, Transaction } from '../types';
import { UsaaLogo } from './UsaaLogo';

interface StatementModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: BankAccount[];
  transactions: Transaction[];
}

export const StatementModal: React.FC<StatementModalProps> = ({
  isOpen,
  onClose,
  accounts,
  transactions
}) => {
  if (!isOpen) return null;

  const checking = accounts.find(a => a.type === 'checking') || accounts[0];
  const savings = accounts.find(a => a.type === 'savings') || accounts[1];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full overflow-hidden border border-[#E0E8F0] my-8 animate-in fade-in duration-150">
        {/* Top Control Bar */}
        <div className="bg-[#082F53] px-6 py-3 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">USAA Official Account Statement (Demo)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1 bg-white/10 hover:bg-white/20 text-xs rounded font-medium transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button onClick={onClose} className="p-1 hover:bg-white/10 rounded">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Formal Bank Statement */}
        <div className="p-8 space-y-6 text-slate-800 font-sans print:p-0">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-[#082F53] pb-4">
            <div>
              <UsaaLogo variant="dark" size="md" />
              <div className="text-xs text-slate-500 mt-2">
                USAA Federal Savings Bank<br />
                9800 Fredericksburg Road<br />
                San Antonio, TX 78288-0020
              </div>
            </div>
            <div className="text-right text-xs">
              <div className="text-lg font-bold text-[#082F53]">ACCOUNT STATEMENT</div>
              <div>Statement Period: Oct 01, 2026 - Oct 31, 2026</div>
              <div>Member Number: 884-9102-12</div>
              <div>Page: 1 of 1</div>
            </div>
          </div>

          {/* Member Info */}
          <div className="flex justify-between text-xs bg-slate-50 p-4 rounded border border-slate-200">
            <div>
              <div className="font-bold text-slate-900 text-sm">Danny Vance</div>
              <div>9800 Fredericksburg Rd</div>
              <div>San Antonio, TX 78288</div>
            </div>
            <div className="text-right space-y-1">
              <div><strong>Primary Checking:</strong> {checking?.accountNumber}</div>
              <div><strong>Routing Transit:</strong> 314074269</div>
              <div><strong>FDIC Insured:</strong> Up to $250,000</div>
            </div>
          </div>

          {/* Account Summary Table */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#082F53] mb-2">
              Deposit Account Summary
            </h4>
            <table className="w-full text-xs text-left border border-slate-200 divide-y divide-slate-200">
              <thead className="bg-[#082F53] text-white">
                <tr>
                  <th className="p-2">Account Name</th>
                  <th className="p-2">Number</th>
                  <th className="p-2 text-right">Starting Balance</th>
                  <th className="p-2 text-right">Ending Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-2 font-medium">{checking?.name}</td>
                  <td className="p-2 font-mono">{checking?.accountNumber}</td>
                  <td className="p-2 text-right">$1,329.86</td>
                  <td className="p-2 text-right font-bold text-[#16803D]">${checking?.balance.toFixed(2)}</td>
                </tr>
                <tr>
                  <td className="p-2 font-medium">{savings?.name}</td>
                  <td className="p-2 font-mono">{savings?.accountNumber}</td>
                  <td className="p-2 text-right">$6,220.15</td>
                  <td className="p-2 text-right font-bold text-[#16803D]">${savings?.balance.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Transaction Activity Table */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#082F53] mb-2">
              Recent Transaction Details
            </h4>
            <table className="w-full text-xs text-left border border-slate-200 divide-y divide-slate-200">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="p-2">Date</th>
                  <th className="p-2">Description / Merchant</th>
                  <th className="p-2">Reference</th>
                  <th className="p-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.slice(0, 8).map(tx => (
                  <tr key={tx.id}>
                    <td className="p-2 text-slate-500 whitespace-nowrap">{tx.date}</td>
                    <td className="p-2 font-medium text-slate-800">{tx.description}</td>
                    <td className="p-2 font-mono text-[10px] text-slate-400">{tx.reference}</td>
                    <td className={`p-2 text-right font-semibold ${tx.amount > 0 ? 'text-[#16803D]' : 'text-slate-900'}`}>
                      {tx.amount > 0 ? '+' : ''}${tx.amount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Legal statement footer */}
          <div className="pt-4 border-t border-slate-200 text-[10px] text-slate-400 leading-relaxed text-center">
            USAA Federal Savings Bank, Member FDIC. Equal Housing Lender. Simulated banking statement generated for evaluation and demonstration purposes.
          </div>
        </div>
      </div>
    </div>
  );
};
