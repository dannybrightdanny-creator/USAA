import React from 'react';
import { TrendingUp, ShieldCheck, ArrowUpRight, BarChart3, AlertCircle } from 'lucide-react';

export const InvestmentsView: React.FC = () => {
  const holdings = [
    { name: 'USAA 500 Index Fund (USSPX)', value: 41250.80, change: '+1.45%', shares: 82.4, ytd: '+14.2%' },
    { name: 'USAA Extended Market Index (USMIX)', value: 18420.15, change: '+0.88%', shares: 54.1, ytd: '+11.8%' },
    { name: 'USAA Total Return Bond (USIBX)', value: 12500.00, change: '-0.12%', shares: 110.2, ytd: '+4.5%' },
    { name: 'Government Money Market (UAGXX)', value: 5000.00, change: '0.00%', shares: 5000.0, ytd: '+5.1%' },
  ];

  const totalPortfolio = holdings.reduce((sum, h) => sum + h.value, 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102D4F]">USAA Investments & Wealth</h1>
          <p className="text-xs text-[#60758F]">Simulated portfolio tracking, Roth IRA, and low-cost index funds.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500">Total Portfolio Value</div>
          <div className="text-2xl font-extrabold text-[#102D4F] mt-1">${totalPortfolio.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">+8.6% Total Gain</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500">Roth IRA Contribution (2026)</div>
          <div className="text-2xl font-extrabold text-[#1769C2] mt-1">$4,500.00</div>
          <div className="text-[10px] text-slate-400 mt-0.5">$2,500 remaining to max</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500">Asset Allocation</div>
          <div className="text-2xl font-extrabold text-slate-800 mt-1">78% Stocks / 22% Bonds</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Aggressive Growth Model</div>
        </div>
      </div>

      {/* Holdings Table */}
      <div className="bg-white rounded-xl border border-[#E0E8F0] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-sm font-bold text-[#102D4F]">Investment Portfolio Holdings</h3>
          <span className="text-xs text-slate-400">Prices delayed 15 minutes</span>
        </div>

        <div className="divide-y divide-slate-100">
          {holdings.map((h) => (
            <div key={h.name} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div>
                <div className="text-sm font-semibold text-[#102D4F]">{h.name}</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {h.shares} Shares · YTD Return: <span className="text-emerald-700 font-semibold">{h.ytd}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-[#102D4F]">${h.value.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                <div className={`text-xs font-semibold ${h.change.startsWith('+') ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {h.change}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
