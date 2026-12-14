import React from 'react';
import { ChevronRight, Target, FileText, Headphones } from 'lucide-react';
import { AccountsCard } from '../components/AccountsCard';
import { RecentTransactionsCard } from '../components/RecentTransactionsCard';
import { QuickActionsCard } from '../components/QuickActionsCard';
import { UsaaLogo } from '../components/UsaaLogo';
import { BankAccount, Transaction, User } from '../types';

interface DashboardViewProps {
  user: User | null;
  accounts: BankAccount[];
  transactions: Transaction[];
  onSelectAccount: (account: BankAccount) => void;
  onSelectTransaction: (tx: Transaction) => void;
  onViewAllAccounts: () => void;
  onViewAllTransactions: () => void;
  onTransferMoney: () => void;
  onPayBills: () => void;
  onDepositCheck: () => void;
  onZelle: () => void;
  onManageCards: () => void;
  onOpenStatement?: () => void;
  onSecurityLearnMore: () => void;
  onSpendingDetails: () => void;
  onPromoClick: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  accounts,
  transactions,
  onSelectAccount,
  onSelectTransaction,
  onViewAllAccounts,
  onViewAllTransactions,
  onTransferMoney,
  onPayBills,
  onDepositCheck,
  onManageCards,
  onOpenStatement,
  onSecurityLearnMore,
  onSpendingDetails,
  onPromoClick
}) => {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const formatLastLogin = (isoString?: string) => {
    if (!isoString) return 'Dec 10, 2026 at 9:14 PM CST';
    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) return 'Dec 10, 2026 at 9:14 PM CST';
    const datePart = parsed.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const timePart = parsed.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
    return `${datePart} at ${timePart}`;
  };

  const firstName = user?.firstName || 'Danny';

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      {/* Top Greeting Hero Banner matching reference image */}
      <div
        className="relative overflow-hidden rounded-md border border-[#DCE4EE] px-6 py-4 sm:py-5 flex items-center justify-between gap-4 shadow-xs"
        style={{
          background:
            'linear-gradient(90deg, #FFFFFF 0%, #F7FAFE 46%, #DFE8F3 78%, #CFDCEB 100%)',
        }}
      >
        <div className="relative z-10 min-w-0">
          <h1 className="text-2xl sm:text-[30px] font-semibold text-[#0A2F5A] tracking-tight leading-tight">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-1 font-normal">
            Last login: {formatLastLogin(user?.lastLogin)}
          </p>
        </div>

        {/* Center-Right Brand Tagline + Editorial Military Family Illustration */}
        <div className="relative z-10 hidden md:flex items-center gap-6 pr-24 lg:pr-36 shrink-0">
          <div className="flex items-center gap-4">
            <UsaaLogo variant="dark" size="sm" layout="stacked" />
            <div className="h-9 w-px bg-[#94A3B8]/50" />
            <span className="text-sm font-semibold text-[#0A2F5A] tracking-tight whitespace-nowrap">
              Together, we go further<sup className="text-[10px] font-normal">®</sup>
            </span>
          </div>
        </div>

        {/* Subtle Right-Edge Scenic Silhouette Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute right-0 bottom-0 top-0 w-44 lg:w-52 overflow-hidden opacity-85"
        >
          <svg
            viewBox="0 0 220 120"
            className="w-full h-full"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="xMaxYMax slice"
          >
            <defs>
              <linearGradient id="skyFade" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#DFE8F3" stopOpacity="1" />
                <stop offset="40%" stopColor="#DFE8F3" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="soldierCoat" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4B5548" />
                <stop offset="100%" stopColor="#2F382D" />
              </linearGradient>
            </defs>
            {/* Soft horizon hill */}
            <path d="M20 120C65 96 140 94 220 105V120H20Z" fill="#B8C7D9" fillOpacity="0.45" />
            {/* Service member back/shoulders silhouette */}
            <circle cx="118" cy="36" r="14" fill="#8C6E58" />
            <path d="M104 33C104 24 111 19 118 19C125 19 132 24 132 33C130 28 124 26 118 26C112 26 106 28 104 33Z" fill="#3B2F27" />
            <path
              d="M74 120C76 80 88 58 118 56C148 58 164 78 168 120H74Z"
              fill="url(#soldierCoat)"
            />
            {/* Child silhouette held on shoulder */}
            <circle cx="152" cy="48" r="11" fill="#C9A286" />
            <path d="M142 42C146 33 159 33 163 44C165 50 164 56 161 60C160 51 155 46 142 42Z" fill="#4A3222" />
            <path
              d="M126 66C136 62 150 61 163 66C174 71 180 92 182 120H129C132 96 132 78 126 66Z"
              fill="#6B7A8F"
            />
            {/* Child's arm resting on parent's shoulder */}
            <path
              d="M148 68C136 67 124 64 116 61"
              stroke="#C9A286"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <rect x="0" y="0" width="90" height="120" fill="url(#skyFade)" />
          </svg>
        </div>
      </div>

      {/* Main 2-Column Desktop Grid matching reference image */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Primary Column (8 cols on desktop) */}
        <div className="lg:col-span-8 space-y-5">
          <AccountsCard
            accounts={accounts}
            onSelectAccount={onSelectAccount}
            onViewAll={onViewAllAccounts}
          />

          <RecentTransactionsCard
            transactions={transactions}
            accounts={accounts}
            onSelectTransaction={onSelectTransaction}
            onViewAllActivity={onViewAllTransactions}
          />
        </div>

        {/* Right Secondary Column (4 cols on desktop) */}
        <div className="lg:col-span-4 space-y-5">
          <QuickActionsCard
            onTransferMoney={onTransferMoney}
            onPayBills={onPayBills}
            onDepositCheck={onDepositCheck}
            onViewStatements={onOpenStatement || onViewAllAccounts}
            onManageCards={onManageCards}
          />

          {/* USAA Rewards Visa Card Spotlight Panel matching reference image */}
          <div
            className="rounded-md border border-[#D3DFEC] p-5 text-center shadow-xs flex flex-col items-center"
            style={{
              background: 'linear-gradient(180deg, #F5F8FC 0%, #DCE6F2 100%)',
            }}
          >
            {/* Custom Metallic USAA Visa Card Graphic */}
            <div className="w-44 h-28 rounded-lg shadow-lg relative overflow-hidden p-3.5 text-left text-white -rotate-3 transition-transform duration-200 hover:rotate-0 border border-white/15"
              style={{
                background: 'linear-gradient(135deg, #0D2C4D 0%, #1C4B7A 52%, #0A213C 100%)',
              }}
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.35) 1px, transparent 0)',
                  backgroundSize: '8px 8px',
                }}
              />
              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <svg viewBox="0 0 42 36" className="h-3.5 w-auto" fill="none">
                    <path d="M2.5 32.5L10 3.5H15.5L8 32.5H2.5Z" fill="#FFFFFF" />
                    <path d="M11.5 32.5L19 3.5H24.5L17 32.5H11.5Z" fill="#FFFFFF" />
                    <path d="M20.5 32.5L28 3.5H33.5L26 32.5H20.5Z" fill="#FFFFFF" />
                  </svg>
                  <span className="text-[11px] font-bold tracking-wider">USAA</span>
                </div>
              </div>

              <div className="relative z-10 mt-3 w-7 h-5 rounded-xs bg-gradient-to-br from-slate-200 to-slate-400 border border-white/40" />

              <div className="relative z-10 mt-3 flex items-end justify-between">
                <span className="text-[9px] text-blue-100/80 tracking-widest font-mono">
                  •••• 9010
                </span>
                <span className="text-sm font-black italic tracking-wider text-white">
                  VISA
                </span>
              </div>
            </div>

            <p className="mt-4 text-sm font-medium text-[#0A2F5A] leading-snug max-w-[210px]">
              Earn rewards with USAA Rewards Visa® Card.
            </p>

            <button
              type="button"
              onClick={onPromoClick}
              className="mt-3.5 px-7 py-2 bg-[#F4C430] hover:bg-[#e5b522] text-[#0A2F5A] text-xs sm:text-sm font-bold rounded shadow-xs transition-colors cursor-pointer"
            >
              Learn More
            </button>
          </div>
        </div>
      </div>

      {/* Bottom 3-Column Utility Cards matching reference image */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Your Goals */}
        <div className="bg-white rounded-md border border-[#DCE4EE] p-5 shadow-xs flex items-start gap-4">
          <div className="w-11 h-11 rounded-full bg-[#EEF4FB] flex items-center justify-center text-[#1662B8] shrink-0">
            <Target className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm sm:text-base font-bold text-[#0A2F5A]">Your Goals</h4>
            <p className="text-xs text-[#475569] mt-1 leading-relaxed">
              Stay on track with your financial goals.
            </p>
            <button
              type="button"
              onClick={onSpendingDetails}
              className="mt-2.5 inline-flex items-center gap-0.5 text-xs sm:text-sm font-semibold text-[#1769C2] hover:text-[#0f4e91] transition-colors"
            >
              <span>Set a Goal</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card 2: Statements & Documents */}
        <div className="bg-white rounded-md border border-[#DCE4EE] p-5 shadow-xs flex items-start gap-4">
          <div className="w-11 h-11 rounded-full bg-[#EEF4FB] flex items-center justify-center text-[#1662B8] shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm sm:text-base font-bold text-[#0A2F5A]">
              Statements &amp; Documents
            </h4>
            <p className="text-xs text-[#475569] mt-1 leading-relaxed">
              Access your statements and tax documents.
            </p>
            <button
              type="button"
              onClick={onOpenStatement || onViewAllAccounts}
              className="mt-2.5 inline-flex items-center gap-0.5 text-xs sm:text-sm font-semibold text-[#1769C2] hover:text-[#0f4e91] transition-colors"
            >
              <span>View Documents</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card 3: Need Help? */}
        <div className="bg-white rounded-md border border-[#DCE4EE] p-5 shadow-xs flex items-start gap-4">
          <div className="w-11 h-11 rounded-full bg-[#EEF4FB] flex items-center justify-center text-[#1662B8] shrink-0">
            <Headphones className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm sm:text-base font-bold text-[#0A2F5A]">Need Help?</h4>
            <p className="text-xs text-[#475569] mt-1 leading-relaxed">
              We&apos;re here 24/7.
            </p>
            <button
              type="button"
              onClick={onSecurityLearnMore}
              className="mt-2.5 inline-flex items-center text-xs sm:text-sm font-semibold text-[#1769C2] hover:text-[#0f4e91] transition-colors tabular-nums"
            >
              1-800-531-8722
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
