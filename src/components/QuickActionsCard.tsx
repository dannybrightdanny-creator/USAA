import React from 'react';
import {
  ArrowLeftRight,
  Calendar,
  Camera,
  FileText,
  CreditCard
} from 'lucide-react';

interface QuickActionsCardProps {
  onTransferMoney: () => void;
  onPayBills: () => void;
  onDepositCheck: () => void;
  onViewStatements: () => void;
  onManageCards: () => void;
}

export const QuickActionsCard: React.FC<QuickActionsCardProps> = ({
  onTransferMoney,
  onPayBills,
  onDepositCheck,
  onViewStatements,
  onManageCards
}) => {
  const actions = [
    {
      id: 'transfer',
      label: 'Transfer Funds',
      icon: ArrowLeftRight,
      onClick: onTransferMoney
    },
    {
      id: 'bill-pay',
      label: 'Pay Bills',
      icon: Calendar,
      onClick: onPayBills
    },
    {
      id: 'deposit',
      label: 'Mobile Deposit',
      icon: Camera,
      onClick: onDepositCheck
    },
    {
      id: 'statements',
      label: 'View Statements',
      icon: FileText,
      onClick: onViewStatements
    },
    {
      id: 'manage-cards',
      label: 'Manage Debit Card',
      icon: CreditCard,
      onClick: onManageCards
    }
  ];

  return (
    <div className="bg-white rounded-md border border-[#DCE4EE] shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-[#E5ECF4]">
        <h3 className="text-base sm:text-lg font-bold text-[#0A2F5A] tracking-tight">
          Quick Actions
        </h3>
      </div>

      {/* Action Rows matching reference image */}
      <div className="divide-y divide-[#EEF2F7]">
        {actions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              onClick={act.onClick}
              className="w-full px-5 py-3 flex items-center gap-3.5 text-left hover:bg-[#F8FAFC] transition-colors group cursor-pointer"
            >
              <Icon className="w-[18px] h-[18px] text-[#1662B8] shrink-0" />
              <span className="text-sm font-medium text-[#1769C2] group-hover:text-[#0A2F5A] group-hover:underline transition-colors">
                {act.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
