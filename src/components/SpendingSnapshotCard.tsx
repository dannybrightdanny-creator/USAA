import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';

interface SpendingSnapshotCardProps {
  onViewDetails: () => void;
}

interface Category {
  name: string;
  pct: number;
  amount: number;
  color: string;
}

export const SpendingSnapshotCard: React.FC<SpendingSnapshotCardProps> = ({
  onViewDetails
}) => {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  // Exact categories and percentages from reference image
  const categories: Category[] = [
    { name: 'Housing', pct: 42, amount: 786.24, color: '#1769C2' },
    { name: 'Auto', pct: 18, amount: 336.96, color: '#16803D' },
    { name: 'Food', pct: 12, amount: 224.64, color: '#EAB308' },
    { name: 'Shopping', pct: 10, amount: 187.20, color: '#8B5CF6' },
    { name: 'Other', pct: 18, amount: 336.96, color: '#94A3B8' },
  ];

  const totalSpending = 1872;

  // Calculate SVG arc paths for donut
  const radius = 64;
  const strokeWidth = 18;
  const center = 78;
  const circumference = 2 * Math.PI * radius;

  let accumulatedPercent = 0;

  return (
    <div className="bg-white rounded-lg border border-[#E0E8F0] shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#F0F4F8] flex items-center justify-between">
        <h3 className="text-lg font-bold text-[#102D4F] tracking-tight">
          Spending Snapshot
        </h3>
        <button
          onClick={onViewDetails}
          className="text-xs sm:text-sm font-semibold text-[#1769C2] hover:text-[#0f4e91] flex items-center gap-1 transition-colors"
        >
          View details
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Donut and Legend matching reference */}
      <div className="p-5 flex flex-col sm:flex-row items-center justify-between gap-5">
        {/* SVG Donut Chart */}
        <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
          <svg
            viewBox="0 0 156 156"
            className="w-full h-full -rotate-90 transform"
          >
            {categories.map((cat) => {
              const strokeDasharray = `${(cat.pct / 100) * circumference} ${circumference}`;
              const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
              accumulatedPercent += cat.pct;

              const isHovered = activeCategory === cat.name;

              return (
                <circle
                  key={cat.name}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="transparent"
                  stroke={cat.color}
                  strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setActiveCategory(cat.name)}
                  onMouseLeave={() => setActiveCategory(null)}
                />
              );
            })}
          </svg>

          {/* Center Text in Donut Hole matching reference */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
            <span className="text-xl font-extrabold text-[#102D4F] tracking-tight leading-none">
              ${activeCategory
                ? categories.find(c => c.name === activeCategory)?.amount.toFixed(0)
                : totalSpending.toLocaleString()}
            </span>
            <span className="text-[10px] text-[#60758F] font-medium leading-tight mt-1">
              {activeCategory ? activeCategory : 'Total spending'}
            </span>
            <span className="text-[10px] text-[#60758F] font-medium leading-tight">
              {activeCategory ? `${categories.find(c => c.name === activeCategory)?.pct}% of total` : 'this month'}
            </span>
          </div>
        </div>

        {/* Legend List on Right matching reference */}
        <div className="w-full sm:w-auto flex-1 space-y-2">
          {categories.map((cat) => {
            const isHovered = activeCategory === cat.name;
            return (
              <div
                key={cat.name}
                onMouseEnter={() => setActiveCategory(cat.name)}
                onMouseLeave={() => setActiveCategory(null)}
                className={`flex items-center justify-between text-xs py-0.5 px-2 rounded cursor-pointer transition-colors ${
                  isHovered ? 'bg-slate-50 font-semibold' : 'text-[#60758F]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className={`${isHovered ? 'text-[#102D4F]' : 'text-[#102D4F]'}`}>
                    {cat.name}
                  </span>
                </div>
                <span className="font-semibold text-[#102D4F] ml-4 font-mono">
                  {cat.pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
