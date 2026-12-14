import React from 'react';
import { ChevronRight } from 'lucide-react';
import { BankAccount } from '../types';

interface PromoBannerProps {
  accounts?: BankAccount[];
  onLearnMore?: () => void;
}

export const PromoBanner: React.FC<PromoBannerProps> = ({ accounts = [], onLearnMore }) => {
  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(val);

  const openDepositAccounts = accounts.filter(
    (acc) => (acc.type === 'checking' || acc.type === 'savings') && acc.status !== 'closed'
  );
  const displayAccounts =
    openDepositAccounts.length > 0
      ? openDepositAccounts
      : accounts.filter((acc) => acc.status !== 'closed');

  const totalAvailableBalance = displayAccounts.reduce(
    (sum, acc) => sum + (acc.availableBalance ?? acc.balance),
    0
  );

  return (
    <div
      onClick={onLearnMore}
      className="relative overflow-hidden rounded-lg shadow-sm border border-[#E0E8F0] cursor-pointer group transition-all duration-200 hover:shadow-md"
      style={{
        background: 'linear-gradient(135deg, #072B4D 0%, #103D66 45%, #255582 100%)',
        minHeight: '148px'
      }}
    >
      {/* Background Scenic Mountain Silhouette & Flag Graphics */}
      <div className="absolute inset-0 pointer-events-none opacity-40 mix-blend-screen overflow-hidden">
        {/* Layered mountain silhouettes */}
        <svg
          viewBox="0 0 1000 240"
          preserveAspectRatio="none"
          className="absolute bottom-0 w-full h-full text-blue-300"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Distant mountain peaks */}
          <path
            d="M0 180L140 100L260 140L380 70L510 130L630 60L780 150L900 90L1000 130V240H0V180Z"
            fill="currentColor"
            fillOpacity="0.25"
          />
          {/* Midground peaks */}
          <path
            d="M0 200L180 120L310 160L450 110L590 170L710 100L860 180L1000 140V240H0V200Z"
            fill="currentColor"
            fillOpacity="0.4"
          />
          {/* Foreground foothills */}
          <path
            d="M0 215L220 160L420 190L600 150L800 200L1000 175V240H0V215Z"
            fill="#06223B"
            fillOpacity="0.7"
          />
        </svg>
      </div>

      {/* American Flag graphic on the right edge */}
      <div className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-90 group-hover:scale-105 transition-transform duration-300">
        <div className="relative w-12 sm:w-16 h-20 sm:h-24 flex items-center justify-center">
          {/* Stylized flag on flagpole */}
          <div className="w-[3px] h-full bg-slate-300 rounded-full shadow" />
          <div className="w-10 sm:w-14 h-8 sm:h-10 -ml-0.5 rounded-xs overflow-hidden shadow-md border border-white/20 flex flex-col">
            <div className="h-1/2 bg-[#B22234] flex">
              <div className="w-4 h-full bg-[#3C3B6E] flex items-center justify-center text-[7px] text-white">★</div>
              <div className="flex-1 flex flex-col justify-between">
                <div className="h-[2px] bg-white" />
                <div className="h-[2px] bg-white" />
              </div>
            </div>
            <div className="h-1/2 bg-white flex flex-col justify-between">
              <div className="h-[2px] bg-[#B22234]" />
              <div className="h-[2px] bg-[#B22234]" />
            </div>
          </div>
        </div>
      </div>

      {/* Account Available Balance summary */}
      <div className="relative z-10 p-5 sm:p-6 text-white max-w-lg pr-20 sm:pr-28">
        <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-blue-200">
          <span>Account Available Balance</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1 text-white tabular-nums">
          {formatCurrency(totalAvailableBalance)}
        </h2>

        <div className="mt-2 text-xs sm:text-sm text-blue-100 font-medium flex items-center gap-x-2.5 gap-y-1 flex-wrap">
          {displayAccounts.length > 0 ? (
            displayAccounts.slice(0, 3).map((acc, idx) => (
              <React.Fragment key={acc.id}>
                {idx > 0 && <span className="text-blue-300/60">|</span>}
                <span className="tabular-nums">
                  {acc.name} ({acc.accountNumber}):{' '}
                  <span className="font-semibold text-white">
                    {formatCurrency(acc.availableBalance ?? acc.balance)}
                  </span>
                </span>
              </React.Fragment>
            ))
          ) : (
            <span>No active accounts available</span>
          )}
        </div>

        <div className="mt-3.5 inline-flex items-center gap-1 text-xs font-semibold text-blue-200 group-hover:text-white group-hover:translate-x-1 transition-all">
          <span>View accounts</span>
          <ChevronRight className="w-4 h-4 text-white/90" />
        </div>
      </div>
    </div>
  );
};
