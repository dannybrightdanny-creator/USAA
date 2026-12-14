import React from 'react';
import { ChevronRight, Car, PiggyBank } from 'lucide-react';
import { BankAccount } from '../types';

interface AccountsCardProps {
  accounts: BankAccount[];
  onSelectAccount: (account: BankAccount) => void;
  onViewAll: () => void;
}

export const AccountsCard: React.FC<AccountsCardProps> = ({
  accounts,
  onSelectAccount,
  onViewAll
}) => {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(val);
  };

  const openDepositAccounts = accounts.filter(
    (acc) =>
      (acc.type === 'checking' || acc.type === 'savings') &&
      acc.status !== 'closed' &&
      acc.status !== 'pending_approval'
  );
  const balanceSource =
    openDepositAccounts.length > 0
      ? openDepositAccounts
      : accounts.filter((acc) => acc.status !== 'closed' && acc.status !== 'pending_approval');
  const totalAvailableBalance = balanceSource.reduce(
    (sum, acc) => sum + (acc.availableBalance ?? acc.balance),
    0
  );

  const renderIcon = (type: string) => {
    if (type === 'checking') {
      return (
        <div className="w-11 h-8 rounded bg-[#1662B8] flex flex-col justify-between p-1.5 text-white shrink-0 shadow-xs">
          <div className="w-full h-1 bg-white/30 rounded-xs" />
          <div className="flex items-center justify-between">
            <div className="w-3 h-2 bg-white/80 rounded-xs" />
            <div className="w-2.5 h-1 bg-white/50 rounded-xs" />
          </div>
        </div>
      );
    }
    if (type === 'savings') {
      return (
        <div className="w-11 h-8 rounded bg-[#EAF2FB] flex items-center justify-center text-[#1662B8] shrink-0">
          <PiggyBank className="w-6 h-6" />
        </div>
      );
    }
    if (type === 'credit') {
      return (
        <div className="w-11 h-8 rounded bg-[#0A2F5A] flex items-center justify-center text-white shrink-0 shadow-xs">
          <span className="text-[11px] font-black italic tracking-wider">VISA</span>
        </div>
      );
    }
    return (
      <div className="w-11 h-8 rounded bg-[#0A2F5A] flex items-center justify-center text-white shrink-0 shadow-xs">
        <Car className="w-5 h-5" />
      </div>
    );
  };

  const formatAccountMask = (mask: string) => {
    const digits = mask.replace(/[^0-9]/g, '');
    return digits ? `...${digits.slice(-4)}` : mask;
  };

  return (
    <div className="bg-white rounded-md border border-[#DCE4EE] shadow-xs overflow-hidden">
      {/* Dark Navy Card Header matching reference image */}
      <div className="bg-[#0A2F5A] px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-white">
        <button
          type="button"
          onClick={onViewAll}
          className="text-base sm:text-lg font-bold tracking-tight hover:text-blue-100 transition-colors"
        >
          My Accounts
        </button>
        <div className="flex items-baseline gap-2 text-right">
          <span className="text-xs sm:text-sm text-blue-100/90 font-normal">
            Total Available Balance:
          </span>
          <span className="text-base sm:text-lg font-bold tracking-tight tabular-nums">
            {formatCurrency(totalAvailableBalance)}
          </span>
        </div>
      </div>

      {/* Account Rows */}
      <div className="divide-y divide-[#E5ECF4]">
        {accounts.map((account) => (
          <div
            key={account.id}
            onClick={() => onSelectAccount(account)}
            className="px-5 py-3.5 flex items-center justify-between hover:bg-[#F8FAFC] transition-colors cursor-pointer group"
          >
            {/* Left: Icon Tile + Names */}
            <div className="flex items-center gap-3.5 min-w-0">
              {renderIcon(account.type)}
              <div className="truncate">
                <div className="flex items-center gap-2">
                  <span className="text-[15px] font-bold text-[#0A2F5A] group-hover:text-[#1769C2] transition-colors truncate">
                    {account.name}
                  </span>
                  {account.status === 'pending_approval' && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-100 text-amber-800 shrink-0">
                      Pending Approval
                    </span>
                  )}
                  {(account.status === 'blocked' || account.locked) && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-red-100 text-red-700 shrink-0">
                      Blocked
                    </span>
                  )}
                  {account.transferBlocked && account.status === 'open' && !account.locked && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-100 text-amber-800 shrink-0">
                      Transfers Blocked
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#60758F] font-mono tracking-wide mt-0.5">
                  {formatAccountMask(account.accountNumber)}
                </div>
              </div>
            </div>

            {/* Right: Balances + Chevron */}
            <div className="flex items-center gap-3 text-right shrink-0 ml-4">
              <div>
                <div className="text-base sm:text-[17px] font-bold text-[#0A2F5A] tracking-tight tabular-nums">
                  {formatCurrency(
                    account.type === 'checking' || account.type === 'savings'
                      ? (account.availableBalance ?? account.balance)
                      : account.balance
                  )}
                </div>
                <div className="text-xs text-[#60758F]">
                  {account.balanceLabel}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#0A2F5A]/70 group-hover:text-[#1769C2] group-hover:translate-x-0.5 transition-all" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
