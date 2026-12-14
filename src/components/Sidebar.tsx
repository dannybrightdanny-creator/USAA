import React from 'react';
import {
  Home,
  Wallet,
  ArrowLeftRight,
  FileText,
  Camera,
  PieChart,
  CreditCard,
  Building2,
  TrendingUp,
  Shield,
  Star,
  UserCheck,
  ShieldAlert,
  Settings
} from 'lucide-react';
import { ActiveTab } from '../types';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  isAdmin?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isMobileOpen,
  onCloseMobile,
  isAdmin = false
}) => {
  const navItems = [
    { id: 'home' as ActiveTab, label: 'Home', icon: Home },
    { id: 'accounts' as ActiveTab, label: 'Accounts', icon: Wallet },
    { id: 'transfers' as ActiveTab, label: 'Transfers', icon: ArrowLeftRight },
    { id: 'bill-pay' as ActiveTab, label: 'Bill Pay', icon: FileText },
    { id: 'mobile-deposit' as ActiveTab, label: 'Mobile Deposit', icon: Camera },
    { id: 'spending' as ActiveTab, label: 'Spending & Budgeting', icon: PieChart },
    { id: 'credit-cards' as ActiveTab, label: 'Credit Cards', icon: CreditCard },
    { id: 'loans' as ActiveTab, label: 'Loans', icon: Building2 },
    { id: 'investments' as ActiveTab, label: 'Investments', icon: TrendingUp },
    { id: 'insurance' as ActiveTab, label: 'Insurance', icon: Shield },
    { id: 'rewards' as ActiveTab, label: 'Rewards', icon: Star },
    { id: 'member-services' as ActiveTab, label: 'Member Services', icon: UserCheck },
  ];

  const handleSelect = (tab: ActiveTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full bg-[#062A4C] text-slate-200 py-3 w-64 select-none">
      <nav className="flex-1 space-y-1 px-3 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-md text-[14px] font-medium transition-all text-left group ${
                isActive
                  ? 'bg-[#164C79] text-white shadow-sm font-semibold'
                  : 'text-slate-300 hover:bg-[#0c355c] hover:text-white'
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                  isActive ? 'text-white' : 'text-slate-300 group-hover:text-white'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Admin Quick Jump Link in Sidebar Footer */}
      <div className="p-3 border-t border-[#113a63] mt-2">
        <button
          onClick={() => handleSelect('admin')}
          className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-md text-xs font-medium transition-colors ${
            activeTab === 'admin'
              ? 'bg-blue-600 text-white'
              : 'text-blue-300 hover:bg-[#0c355c] hover:text-white'
          }`}
        >
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="text-left">
            <div className="font-semibold">Admin Portal</div>
            <div className="text-[10px] text-slate-400">Sandbox Management</div>
          </div>
        </button>

        <div className="mt-3 px-3 text-[11px] text-slate-400/80 leading-snug">
          USAA Federal Savings Bank
          <div className="text-[10px] text-slate-500">Member FDIC · Equal Housing Lender</div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block shrink-0 min-h-[calc(100vh-4rem)] border-r border-[#082845] bg-[#062A4C]">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex-1 max-w-xs w-full shadow-2xl">
            {content}
          </div>
        </div>
      )}
    </>
  );
};
