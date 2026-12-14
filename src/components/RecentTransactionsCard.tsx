import React from 'react';
import { ChevronRight } from 'lucide-react';
import { BankAccount, Transaction } from '../types';

interface RecentTransactionsCardProps {
  transactions: Transaction[];
  accounts?: BankAccount[];
  onSelectTransaction: (tx: Transaction) => void;
  onViewAllActivity: () => void;
}

export const RecentTransactionsCard: React.FC<RecentTransactionsCardProps> = ({
  transactions,
  accounts = [],
  onSelectTransaction,
  onViewAllActivity
}) => {
  const formatCurrency = (val: number) =>
    Math.abs(val).toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    });

  const formatAmount = (tx: Transaction) => {
    const isPositive = tx.amount > 0;
    return {
      text: `${isPositive ? '+' : '-'}${formatCurrency(tx.amount)}`,
      colorClass: isPositive ? 'text-[#16803D]' : 'text-[#0A2F5A]'
    };
  };

  // Compute running balance per account from current available balances
  const runningBalances: Record<string, number> = {};
  const accountTypes: Record<string, string> = {};
  accounts.forEach((acc) => {
    accountTypes[acc.id] = acc.type;
    runningBalances[acc.id] =
      acc.type === 'checking' || acc.type === 'savings'
        ? (acc.availableBalance ?? acc.balance)
        : acc.balance;
  });

  const displayTransactions = transactions.slice(0, 7).map((tx) => {
    const currentBal = runningBalances[tx.accountId];
    const accType = accountTypes[tx.accountId];
    const affectsAvailable =
      tx.status === 'completed' ||
      (tx.status === 'pending' && tx.type === 'debit' && tx.amount < 0 && accType !== 'credit');
    const rowBalance = affectsAvailable && typeof currentBal === 'number' ? currentBal : null;
    if (affectsAvailable && typeof currentBal === 'number') {
      runningBalances[tx.accountId] = currentBal - tx.amount;
    }
    return { tx, rowBalance };
  });

  return (
    <div className="bg-white rounded-md border border-[#DCE4EE] shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 flex items-center justify-between">
        <h3 className="text-base sm:text-lg font-bold text-[#0A2F5A] tracking-tight">
          Recent Transactions
        </h3>
        <button
          onClick={onViewAllActivity}
          className="text-xs sm:text-sm font-semibold text-[#1769C2] hover:text-[#0f4e91] flex items-center gap-0.5 transition-colors whitespace-nowrap"
        >
          <span>View All Transactions</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* 4-column Transactions Table matching reference image */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-y border-[#E5ECF4] bg-[#FAFBFD] text-xs font-bold text-[#0A2F5A]">
              <th className="py-2.5 pl-5 pr-3 whitespace-nowrap">Date</th>
              <th className="py-2.5 px-3">Description</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Amount</th>
              <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF2F7] text-xs sm:text-sm">
            {displayTransactions.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-sm text-[#60758F]">
                  No recent transactions found.
                </td>
              </tr>
            ) : (
              displayTransactions.map(({ tx, rowBalance }) => {
                const { text, colorClass } = formatAmount(tx);
                return (
                  <tr
                    key={tx.id}
                    onClick={() => onSelectTransaction(tx)}
                    className="hover:bg-[#F8FAFC] transition-colors cursor-pointer group"
                  >
                    <td className="py-3 pl-5 pr-3 text-[#334155] whitespace-nowrap tabular-nums">
                      {tx.date}
                    </td>
                    <td className="py-3 px-3 text-[#0A2F5A] font-medium group-hover:text-[#1769C2] transition-colors max-w-[240px] sm:max-w-xs truncate">
                      <span>{tx.description}</span>
                      {tx.status !== 'completed' && (
                        <span
                          className={`ml-2 text-[11px] font-semibold uppercase ${
                            tx.status === 'pending'
                              ? 'text-amber-700'
                              : tx.status === 'reversed'
                              ? 'text-slate-500'
                              : 'text-red-600'
                          }`}
                        >
                          · {tx.status}
                        </span>
                      )}
                    </td>
                    <td className={`py-3 px-3 text-right font-semibold whitespace-nowrap tabular-nums ${colorClass}`}>
                      {text}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right text-[#334155] font-medium whitespace-nowrap tabular-nums">
                      {rowBalance !== null
                        ? rowBalance.toLocaleString('en-US', {
                            style: 'currency',
                            currency: 'USD',
                            minimumFractionDigits: 2
                          })
                        : '—'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
