import React, { useState } from 'react';
import { PieChart, TrendingUp, DollarSign, Calendar, ChevronRight } from 'lucide-react';
import { SpendingSnapshotCard } from '../components/SpendingSnapshotCard';
import { Transaction } from '../types';

interface SpendingViewProps {
  transactions: Transaction[];
  onSelectTransaction: (tx: Transaction) => void;
}

export const SpendingView: React.FC<SpendingViewProps> = ({
  transactions,
  onSelectTransaction
}) => {
  const [selectedMonth, setSelectedMonth] = useState('October 2026');
  const [filterCategory, setFilterCategory] = useState<string>('All');

  const categories = [
    { name: 'Housing', budgeted: 850, spent: 786.24, color: '#1769C2' },
    { name: 'Auto', budgeted: 400, spent: 336.96, color: '#16803D' },
    { name: 'Food', budgeted: 300, spent: 224.64, color: '#EAB308' },
    { name: 'Shopping', budgeted: 250, spent: 187.20, color: '#8B5CF6' },
    { name: 'Other', budgeted: 400, spent: 336.96, color: '#94A3B8' },
  ];

  const totalSpent = categories.reduce((sum, c) => sum + c.spent, 0);
  const totalBudget = categories.reduce((sum, c) => sum + c.budgeted, 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102D4F]">Spending & Budgeting</h1>
          <p className="text-xs text-[#60758F]">Track monthly category expenses and budget performance.</p>
        </div>
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold bg-white text-[#102D4F] focus:outline-none"
        >
          <option>October 2026</option>
          <option>September 2026</option>
          <option>August 2026</option>
        </select>
      </div>

      {/* Primary Donut & Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <SpendingSnapshotCard onViewDetails={() => {}} />
        </div>

        <div className="lg:col-span-6 bg-white rounded-lg border border-[#E0E8F0] p-5 shadow-xs space-y-4">
          <div className="flex justify-between items-baseline border-b border-slate-100 pb-3">
            <div>
              <div className="text-xs text-slate-500">Monthly Budget Progress</div>
              <div className="text-xl font-extrabold text-[#102D4F]">
                ${totalSpent.toFixed(2)} <span className="text-xs font-normal text-slate-400">of ${totalBudget.toFixed(2)}</span>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
              ${(totalBudget - totalSpent).toFixed(2)} Remaining
            </span>
          </div>

          {/* Budget Bars */}
          <div className="space-y-3">
            {categories.map(cat => {
              const pct = Math.min(100, Math.round((cat.spent / cat.budgeted) * 100));
              return (
                <div key={cat.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[#102D4F]">{cat.name}</span>
                    <span className="text-slate-500 font-mono">
                      ${cat.spent.toFixed(2)} / ${cat.budgeted} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
