import React, { useState, useRef, useEffect } from 'react';
import { Search, Bell, ChevronDown, Menu, X, User as UserIcon } from 'lucide-react';
import { UsaaLogo } from './UsaaLogo';
import { ActiveTab, User as UserType } from '../types';

interface HeaderProps {
  user: UserType | null;
  activeTab?: ActiveTab;
  onSelectTab?: (tab: ActiveTab) => void;
  unreadNotifsCount: number;
  onOpenNotifications: () => void;
  onOpenSupport: () => void;
  onLogout: () => void;
  onSearch: (query: string) => void;
  onToggleMobileMenu: () => void;
  isMobileMenuOpen: boolean;
  onNavigateHome: () => void;
  onOpenProfile: () => void;
  onToggleAdmin: () => void;
  isAdminView: boolean;
}

interface NavDropdownItem {
  label: string;
  tab: ActiveTab;
}

interface NavCategory {
  id: string;
  label: string;
  defaultTab: ActiveTab;
  matchTabs: ActiveTab[];
  items?: NavDropdownItem[];
}

export const Header: React.FC<HeaderProps> = ({
  user,
  activeTab = 'home',
  onSelectTab,
  unreadNotifsCount,
  onOpenNotifications,
  onLogout,
  onSearch,
  onToggleMobileMenu,
  isMobileMenuOpen,
  onNavigateHome,
  onOpenProfile,
  onToggleAdmin,
  isAdminView
}) => {
  const [searchVal, setSearchVal] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchVal);
  };

  const navCategories: NavCategory[] = [
    {
      id: 'my-accounts',
      label: 'My Accounts',
      defaultTab: 'home',
      matchTabs: ['home', 'accounts'],
    },
    {
      id: 'transfer-pay',
      label: 'Transfer & Pay',
      defaultTab: 'transfers',
      matchTabs: ['transfers', 'bill-pay', 'mobile-deposit'],
      items: [
        { label: 'Transfer Funds', tab: 'transfers' },
        { label: 'Pay Bills', tab: 'bill-pay' },
        { label: 'Mobile Deposit', tab: 'mobile-deposit' },
      ],
    },
    {
      id: 'planning-advice',
      label: 'Planning & Advice',
      defaultTab: 'spending',
      matchTabs: ['spending', 'credit-cards', 'loans'],
      items: [
        { label: 'Spending & Budgeting', tab: 'spending' },
        { label: 'Credit Cards', tab: 'credit-cards' },
        { label: 'Auto & Personal Loans', tab: 'loans' },
      ],
    },
    {
      id: 'investing',
      label: 'Investing',
      defaultTab: 'investments',
      matchTabs: ['investments'],
      items: [{ label: 'Investment Portfolio', tab: 'investments' }],
    },
    {
      id: 'insurance',
      label: 'Insurance',
      defaultTab: 'insurance',
      matchTabs: ['insurance'],
      items: [{ label: 'Active Policies & Claims', tab: 'insurance' }],
    },
    {
      id: 'membership',
      label: 'Membership',
      defaultTab: 'member-services',
      matchTabs: ['member-services', 'rewards'],
      items: [
        { label: 'Profile & Security', tab: 'member-services' },
        { label: 'USAA Rewards', tab: 'rewards' },
      ],
    },
  ];

  const handleCategoryClick = (cat: NavCategory) => {
    if (!cat.items || cat.items.length === 0) {
      setOpenMenuId(null);
      if (onSelectTab) {
        onSelectTab(cat.defaultTab);
      } else {
        onNavigateHome();
      }
      return;
    }
    setOpenMenuId((prev) => (prev === cat.id ? null : cat.id));
  };

  const handleSubItemClick = (tab: ActiveTab) => {
    setOpenMenuId(null);
    if (onSelectTab) {
      onSelectTab(tab);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0A2D54] text-white border-b border-[#06203E] shadow-md">
      {/* Top Admin Switcher Ribbon */}
      {(user?.role === 'admin' || true) && (
        <div className="bg-[#051F37] text-[11px] py-0.5 px-4 text-center flex items-center justify-end border-b border-white/10 tracking-wider">
          <button
            onClick={onToggleAdmin}
            className={`ml-2 text-[10px] px-2 py-0.5 rounded font-medium transition-colors ${
              isAdminView
                ? 'bg-blue-600 text-white font-bold'
                : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            {isAdminView ? 'Switch to Customer View' : 'Admin Portal'}
          </button>
        </div>
      )}

      {/* Main Header Bar matching reference image */}
      <div className="max-w-[1600px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Mobile hamburger + Stacked USAA Brand + Top Navigation */}
        <div className="flex items-center gap-5 lg:gap-7 h-full min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onToggleMobileMenu}
              className="lg:hidden p-2 text-white hover:bg-[#123c69] rounded-lg transition-colors"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            <button
              onClick={onNavigateHome}
              className="flex items-center justify-center px-1.5 py-1 hover:opacity-90 transition-opacity focus:outline-none shrink-0"
              aria-label="USAA Home"
            >
              <UsaaLogo variant="light" size="md" layout="stacked" />
            </button>
          </div>

          <nav
            ref={navRef}
            className="hidden lg:flex items-center gap-5 xl:gap-7 h-full"
            aria-label="Primary navigation"
          >
            {navCategories.map((cat) => {
              const isActive = cat.matchTabs.includes(activeTab);
              const isMenuOpen = openMenuId === cat.id;
              return (
                <div key={cat.id} className="relative h-full flex items-center">
                  <button
                    type="button"
                    onClick={() => handleCategoryClick(cat)}
                    className={`h-full inline-flex items-center gap-1 text-[13px] font-medium whitespace-nowrap shrink-0 border-b-[3px] transition-colors px-0.5 ${
                      isActive
                        ? 'border-[#F4C430] text-white font-semibold'
                        : 'border-transparent text-slate-100/90 hover:text-white hover:border-white/40'
                    }`}
                  >
                    <span>{cat.label}</span>
                    {cat.items && cat.items.length > 0 && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-300 transition-transform duration-150 ${
                          isMenuOpen ? 'rotate-180 text-white' : ''
                        }`}
                      />
                    )}
                  </button>

                  {cat.items && isMenuOpen && (
                    <div className="absolute left-0 top-full mt-0.5 w-52 bg-white text-[#0A2D54] rounded-md shadow-xl border border-slate-200 py-1.5 z-50">
                      {cat.items.map((item) => (
                        <button
                          key={item.tab}
                          type="button"
                          onClick={() => handleSubItemClick(item.tab)}
                          className={`w-full text-left px-4 py-2 text-xs font-medium transition-colors flex items-center justify-between ${
                            activeTab === item.tab
                              ? 'bg-[#EEF4FA] text-[#1769C2] font-semibold'
                              : 'text-[#0A2D54] hover:bg-slate-50'
                          }`}
                        >
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Right: Compact Search USAA + Bell + Profile + Log Out */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <form onSubmit={handleSearchSubmit} className="relative hidden md:block w-48 xl:w-56">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-200">
              <Search className="w-3.5 h-3.5" />
            </div>
            <input
              type="text"
              value={searchVal}
              onChange={(e) => {
                setSearchVal(e.target.value);
                onSearch(e.target.value);
              }}
              placeholder="Search USAA"
              className="w-full pl-8 pr-3 py-1.5 bg-[#194370] text-white placeholder-slate-200/80 text-xs rounded-sm border border-white/15 focus:outline-none focus:ring-1 focus:ring-[#F4C430] focus:bg-[#1E4D80] transition-colors"
            />
          </form>

          {/* Notifications Bell */}
          <button
            onClick={onOpenNotifications}
            className="relative p-1.5 text-white hover:bg-[#16416E] rounded transition-colors shrink-0"
            title="Messages & Notifications"
            aria-label="Messages & Notifications"
          >
            <Bell className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            {unreadNotifsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[#D32F2F] text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow">
                {unreadNotifsCount}
              </span>
            )}
          </button>

          {/* User Profile & Log Out matching reference image */}
          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                onClick={onOpenProfile}
                className="p-1.5 text-white hover:bg-[#16416E] rounded transition-colors shrink-0"
                title={`Member Profile (${user.firstName})`}
                aria-label="Member Profile"
              >
                <UserIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              </button>
            )}

            <button
              onClick={onLogout}
              className="text-xs sm:text-[13px] font-medium text-white hover:text-[#F4C430] py-1 px-1.5 rounded transition-colors whitespace-nowrap shrink-0"
              title="Log Out of Demo Account"
            >
              Log Out
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
