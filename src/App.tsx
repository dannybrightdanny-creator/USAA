import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { LiveChatWidget } from './components/LiveChatWidget';
import { TransferModal } from './components/TransferModal';
import { BillPayModal } from './components/BillPayModal';
import { MobileDepositModal } from './components/MobileDepositModal';
import { ManageCardsModal } from './components/ManageCardsModal';
import { StatementModal } from './components/StatementModal';
import { NotificationsModal } from './components/NotificationsModal';
import { TransactionDetailModal } from './components/TransactionDetailModal';

import { DashboardView } from './views/DashboardView';
import { AccountsView } from './views/AccountsView';
import { TransfersView } from './views/TransfersView';
import { BillPayView } from './views/BillPayView';
import { MobileDepositView } from './views/MobileDepositView';
import { SpendingView } from './views/SpendingView';
import { CreditCardsView } from './views/CreditCardsView';
import { LoansView } from './views/LoansView';
import { InvestmentsView } from './views/InvestmentsView';
import { InsuranceView } from './views/InsuranceView';
import { RewardsView } from './views/RewardsView';
import { MemberServicesView } from './views/MemberServicesView';
import { AdminPortalView } from './views/AdminPortalView';
import { AuthModal } from './views/AuthModal';

import { User, BankAccount, Transaction, NotificationItem, ActiveTab } from './types';

export default function App() {
  // Check if browser requested /admin
  const initialAdmin = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');

  const [activeTab, setActiveTab] = useState<ActiveTab>(initialAdmin ? 'admin' : 'home');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>({
    id: 'usr_danny',
    name: 'Danny Vance',
    firstName: 'Danny',
    lastName: 'Vance',
    email: 'dannybrightdanny@gmail.com',
    username: 'dannyvance',
    role: 'customer',
    status: 'active',
    memberSince: '2018',
    phone: '(210) 555-0192',
    address: '9800 Fredericksburg Rd, San Antonio, TX 78288',
    securityLevel: 'Enhanced 2FA Enabled',
    lastLogin: new Date().toISOString(),
  });

  // Account balances matching the reference image exactly
  const [accounts, setAccounts] = useState<BankAccount[]>([
    {
      id: 'acc_1234',
      userId: 'usr_danny',
      name: 'USAA Checking',
      accountNumber: '•••• 1234',
      fullAccountNumber: '2109841234',
      routingNumber: '314074269',
      type: 'checking',
      balance: 2843.27,
      availableBalance: 2843.27,
      balanceLabel: 'Available balance',
      icon: 'checking',
      status: 'open',
      interestRate: '0.05%'
    },
    {
      id: 'acc_5678',
      userId: 'usr_danny',
      name: 'USAA Savings',
      accountNumber: '•••• 5678',
      fullAccountNumber: '2109845678',
      routingNumber: '314074269',
      type: 'savings',
      balance: 6420.15,
      availableBalance: 6420.15,
      balanceLabel: 'Available balance',
      icon: 'savings',
      status: 'open',
      interestRate: '4.25% APY'
    },
    {
      id: 'acc_9010',
      userId: 'usr_danny',
      name: 'USAA Visa Signature® Card',
      accountNumber: '•••• 9010',
      fullAccountNumber: '4128009812349010',
      type: 'credit',
      balance: 1238.76,
      creditLimit: 15000.00,
      balanceLabel: 'Current balance',
      icon: 'credit',
      status: 'open',
      locked: false,
      rewardsPoints: 18450,
      dueDate: 'Nov 15, 2026',
      minimumPayment: 35.00
    },
    {
      id: 'acc_3456',
      userId: 'usr_danny',
      name: 'USAA Auto Loan',
      accountNumber: '•••• 3456',
      fullAccountNumber: '7729013456',
      type: 'loan',
      balance: 12687.32,
      originalAmount: 25000.00,
      balanceLabel: 'Current balance',
      icon: 'loan',
      status: 'open',
      interestRate: '4.89% APR',
      monthlyPayment: 428.15,
      nextDueDate: 'Nov 20, 2026'
    }
  ]);

  // Transactions matching the reference image exactly
  const [transactions, setTransactions] = useState<Transaction[]>([
    {
      id: 'tx_1',
      userId: 'usr_danny',
      accountId: 'acc_1234',
      date: 'Oct 24, 2026',
      rawDate: '2026-10-24T09:00:00Z',
      description: 'Direct Deposit - Payroll',
      category: 'Income',
      amount: 2350.00,
      type: 'credit',
      status: 'completed',
      merchant: 'USAA Employer Payroll Direct',
      reference: 'ACH-DIR-9920141'
    },
    {
      id: 'tx_2',
      userId: 'usr_danny',
      accountId: 'acc_1234',
      date: 'Oct 23, 2026',
      rawDate: '2026-10-23T14:32:00Z',
      description: 'Walmart',
      category: 'Shopping',
      amount: -86.42,
      type: 'debit',
      status: 'completed',
      merchant: 'Walmart Supercenter #3421',
      reference: 'POS-DEB-4410291'
    },
    {
      id: 'tx_3',
      userId: 'usr_danny',
      accountId: 'acc_1234',
      date: 'Oct 22, 2026',
      rawDate: '2026-10-22T18:15:00Z',
      description: 'Shell',
      category: 'Auto',
      amount: -52.17,
      type: 'debit',
      status: 'completed',
      merchant: 'Shell Oil Express San Antonio',
      reference: 'POS-DEB-7718290'
    },
    {
      id: 'tx_4',
      userId: 'usr_danny',
      accountId: 'acc_1234',
      date: 'Oct 20, 2026',
      rawDate: '2026-10-20T11:00:00Z',
      description: 'USAA Credit Card Payment',
      category: 'Bill Payment',
      amount: -500.00,
      type: 'debit',
      status: 'completed',
      merchant: 'USAA Credit Card Services',
      reference: 'PMT-INT-1109482'
    },
    {
      id: 'tx_5',
      userId: 'usr_danny',
      accountId: 'acc_1234',
      date: 'Oct 18, 2026',
      rawDate: '2026-10-18T10:14:00Z',
      description: 'Transfer to Savings',
      category: 'Transfer',
      amount: -200.00,
      type: 'debit',
      status: 'completed',
      merchant: 'USAA Internal Transfer',
      reference: 'TRF-INT-3382910'
    }
  ]);

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'notif_1',
      userId: 'usr_danny',
      title: 'Direct Deposit Available',
      message: 'Your payroll direct deposit of $2,350.00 is now posted to USAA Checking (•••• 1234).',
      date: 'Oct 24, 2026',
      read: false,
      type: 'success'
    },
    {
      id: 'notif_2',
      userId: 'usr_danny',
      title: 'Credit Card Statement Ready',
      message: 'Your USAA Visa Signature® Card eStatement for October is now available for review.',
      date: 'Oct 21, 2026',
      read: false,
      type: 'info'
    },
    {
      id: 'notif_3',
      userId: 'usr_danny',
      title: 'Security Verification Complete',
      message: 'New sign-in authorized from San Antonio, TX on Chrome browser.',
      date: 'Oct 19, 2026',
      read: true,
      type: 'security'
    }
  ]);

  // Modals state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferInitialZelle, setTransferInitialZelle] = useState(false);
  const [isBillPayModalOpen, setIsBillPayModalOpen] = useState(false);
  const [isMobileDepositModalOpen, setIsMobileDepositModalOpen] = useState(false);
  const [isManageCardsModalOpen, setIsManageCardsModalOpen] = useState(false);
  const [isStatementModalOpen, setIsStatementModalOpen] = useState(false);
  const [isNotificationsModalOpen, setIsNotificationsModalOpen] = useState(false);
  const [selectedTxForModal, setSelectedTxForModal] = useState<Transaction | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [disputeNotice, setDisputeNotice] = useState<string | null>(null);
  const [transferDestinations, setTransferDestinations] = useState<BankAccount[]>([]);

  // Sync data with backend API
  const refreshData = async (targetUserId?: string) => {
    const uid =
      targetUserId ||
      (user?.role === 'admin' ? 'usr_danny' : user?.id) ||
      'usr_danny';
    const ts = Date.now();
    try {
      const [accRes, txRes] = await Promise.all([
        fetch(`/api/accounts?userId=${encodeURIComponent(uid)}&_t=${ts}`, {
          cache: 'no-store'
        }).then(r => r.json()),
        fetch(`/api/transactions?userId=${encodeURIComponent(uid)}&_t=${ts}`, {
          cache: 'no-store'
        }).then(r => r.json())
      ]);
      if (Array.isArray(accRes.accounts)) {
        setAccounts(accRes.accounts);
      }
      if (Array.isArray(accRes.transferDestinations)) {
        setTransferDestinations(accRes.transferDestinations);
      }
      if (Array.isArray(txRes.transactions)) {
        setTransactions(txRes.transactions);
      }
    } catch {
      // Fallback to current in-memory state
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const visibleTransactions = searchQuery.trim()
    ? transactions.filter(t => {
        const q = searchQuery.toLowerCase();
        return (
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.merchant.toLowerCase().includes(q) ||
          t.reference.toLowerCase().includes(q)
        );
      })
    : transactions;

  const handleToggleCardLock = (cardId: string) => {
    setAccounts(prev => prev.map(a => {
      if (a.id === cardId) {
        return { ...a, locked: !a.locked };
      }
      return a;
    }));
  };

  const handleTransferSuccess = (result?: {
    fromAccountId?: string;
    toAccountId?: string;
    amount?: number;
    reference?: string;
    status?: string;
    updatedAccounts?: BankAccount[];
    updatedDestinations?: BankAccount[];
    updatedTransactions?: Transaction[];
    newTransaction?: Transaction;
  }) => {
    if (Array.isArray(result?.updatedDestinations)) {
      setTransferDestinations(result.updatedDestinations);
    }
    if (Array.isArray(result?.updatedAccounts) && result.updatedAccounts.length > 0) {
      setAccounts(result.updatedAccounts);
    } else if (
      (result?.status === 'completed' || result?.status === 'pending') &&
      result.fromAccountId &&
      typeof result.amount === 'number'
    ) {
      const amt = result.amount;
      const isCompleted = result.status === 'completed';
      setAccounts(prev =>
        prev.map(acc => {
          if (acc.id === result.fromAccountId) {
            if (acc.type === 'credit') {
              return isCompleted
                ? { ...acc, balance: Math.round((acc.balance + amt) * 100) / 100 }
                : acc;
            }
            const nextAvail = Math.round(((acc.availableBalance ?? acc.balance) - amt) * 100) / 100;
            const nextBal = isCompleted ? Math.round((acc.balance - amt) * 100) / 100 : acc.balance;
            return { ...acc, balance: nextBal, availableBalance: nextAvail };
          }
          if (isCompleted && result.toAccountId && acc.id === result.toAccountId) {
            if (acc.type === 'loan' || acc.type === 'credit') {
              return { ...acc, balance: Math.max(0, Math.round((acc.balance - amt) * 100) / 100) };
            }
            const nextAvail = Math.round(((acc.availableBalance ?? acc.balance) + amt) * 100) / 100;
            const nextBal = Math.round((acc.balance + amt) * 100) / 100;
            return { ...acc, balance: nextBal, availableBalance: nextAvail };
          }
          return acc;
        })
      );
    }

    if (Array.isArray(result?.updatedTransactions)) {
      setTransactions(result.updatedTransactions);
    } else if (result?.newTransaction) {
      const tx = result.newTransaction;
      setTransactions(prev => (prev.some(item => item.id === tx.id) ? prev : [tx, ...prev]));
    }

    refreshData();
  };

  const handleBillPaySuccess = (result?: {
    updatedAccounts?: BankAccount[];
    updatedTransactions?: Transaction[];
    newTransaction?: Transaction;
  }) => {
    if (Array.isArray(result?.updatedAccounts) && result.updatedAccounts.length > 0) {
      setAccounts(result.updatedAccounts);
    }
    if (Array.isArray(result?.updatedTransactions)) {
      setTransactions(result.updatedTransactions);
    } else if (result?.newTransaction) {
      const tx = result.newTransaction;
      setTransactions(prev => (prev.some(item => item.id === tx.id) ? prev : [tx, ...prev]));
    }
    refreshData();
  };

  const handleDepositSuccess = (result?: {
    updatedAccounts?: BankAccount[];
    updatedTransactions?: Transaction[];
    newTransaction?: Transaction;
  }) => {
    if (Array.isArray(result?.updatedAccounts) && result.updatedAccounts.length > 0) {
      setAccounts(result.updatedAccounts);
    }
    if (Array.isArray(result?.updatedTransactions)) {
      setTransactions(result.updatedTransactions);
    } else if (result?.newTransaction) {
      const tx = result.newTransaction;
      setTransactions(prev => (prev.some(item => item.id === tx.id) ? prev : [tx, ...prev]));
    }
    refreshData();
  };

  const handleLogout = () => {
    setUser(null);
    setIsAuthModalOpen(true);
  };

  const handleLoginSuccess = (newUser: User) => {
    setUser(newUser);
    if (newUser.role === 'admin') {
      setActiveTab('admin');
      refreshData('usr_danny');
    } else {
      setActiveTab('home');
      refreshData(newUser.id);
    }
  };

  const creditCardAccount = accounts.find(a => a.type === 'credit');
  const autoLoanAccount = accounts.find(a => a.type === 'loan');

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#102D4F] flex flex-col font-sans selection:bg-[#1769C2] selection:text-white">
      {/* Top Header matching reference */}
      <Header
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadNotifsCount={notifications.filter(n => !n.read).length}
        onOpenNotifications={() => setIsNotificationsModalOpen(true)}
        onOpenSupport={() => setActiveTab('member-services')}
        onLogout={handleLogout}
        onSearch={handleSearch}
        onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        isMobileMenuOpen={isMobileMenuOpen}
        onNavigateHome={() => setActiveTab('home')}
        onOpenProfile={() => setActiveTab('member-services')}
        onToggleAdmin={() => setActiveTab(activeTab === 'admin' ? 'home' : 'admin')}
        isAdminView={activeTab === 'admin'}
      />

      {/* Main Body */}
      {activeTab === 'admin' ? (
        <div className="flex-1 p-4 sm:p-6 lg:p-8">
          <AdminPortalView
            onExitAdmin={() => {
              setActiveTab('home');
              refreshData();
            }}
          />
        </div>
      ) : (
        <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
          {/* Left Navigation Sidebar */}
          <Sidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            isMobileOpen={isMobileMenuOpen}
            onCloseMobile={() => setIsMobileMenuOpen(false)}
            isAdmin={user?.role === 'admin'}
          />

          {/* Center & Right Content Area */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
            {disputeNotice && (
              <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-medium flex items-center justify-between gap-2">
                <span>{disputeNotice}</span>
                <button
                  onClick={() => setDisputeNotice(null)}
                  className="text-amber-800 hover:text-amber-950 font-bold px-2 py-0.5 rounded"
                >
                  Dismiss
                </button>
              </div>
            )}

            {activeTab === 'home' && (
              <DashboardView
                user={user}
                accounts={accounts}
                transactions={visibleTransactions}
                onSelectAccount={(acc) => setActiveTab('accounts')}
                onSelectTransaction={(tx) => setSelectedTxForModal(tx)}
                onViewAllAccounts={() => setActiveTab('accounts')}
                onViewAllTransactions={() => setActiveTab('accounts')}
                onTransferMoney={() => {
                  setTransferInitialZelle(false);
                  setIsTransferModalOpen(true);
                }}
                onPayBills={() => setIsBillPayModalOpen(true)}
                onDepositCheck={() => setIsMobileDepositModalOpen(true)}
                onZelle={() => {
                  setTransferInitialZelle(true);
                  setIsTransferModalOpen(true);
                }}
                onManageCards={() => setIsManageCardsModalOpen(true)}
                onOpenStatement={() => setIsStatementModalOpen(true)}
                onSecurityLearnMore={() => setActiveTab('member-services')}
                onSpendingDetails={() => setActiveTab('spending')}
                onPromoClick={() => setActiveTab('rewards')}
              />
            )}

            {activeTab === 'accounts' && (
              <AccountsView
                accounts={accounts}
                transactions={visibleTransactions}
                userId={user?.id || 'usr_danny'}
                onOpenTransfer={(fromAccId) => {
                  setTransferInitialZelle(false);
                  setIsTransferModalOpen(true);
                }}
                onOpenStatement={() => setIsStatementModalOpen(true)}
                onSelectTransaction={(tx) => setSelectedTxForModal(tx)}
                onAccountRequested={() => refreshData()}
              />
            )}

            {activeTab === 'transfers' && (
              <TransfersView
                accounts={accounts}
                transactions={visibleTransactions}
                onOpenTransferModal={() => {
                  setTransferInitialZelle(false);
                  setIsTransferModalOpen(true);
                }}
                onOpenZelleModal={() => {
                  setTransferInitialZelle(true);
                  setIsTransferModalOpen(true);
                }}
                onSelectTransaction={(tx) => setSelectedTxForModal(tx)}
              />
            )}

            {activeTab === 'bill-pay' && (
              <BillPayView
                accounts={accounts}
                transactions={visibleTransactions}
                onOpenBillPayModal={() => setIsBillPayModalOpen(true)}
                onSelectTransaction={(tx) => setSelectedTxForModal(tx)}
              />
            )}

            {activeTab === 'mobile-deposit' && (
              <MobileDepositView
                accounts={accounts}
                onOpenDepositModal={() => setIsMobileDepositModalOpen(true)}
              />
            )}

            {activeTab === 'spending' && (
              <SpendingView
                transactions={transactions}
                onSelectTransaction={(tx) => setSelectedTxForModal(tx)}
              />
            )}

            {activeTab === 'credit-cards' && (
              <CreditCardsView
                creditCard={creditCardAccount}
                onOpenManageModal={() => setIsManageCardsModalOpen(true)}
                onOpenPayCard={() => {
                  setTransferInitialZelle(false);
                  setIsTransferModalOpen(true);
                }}
              />
            )}

            {activeTab === 'loans' && (
              <LoansView
                loan={autoLoanAccount}
                onMakePayment={() => {
                  setTransferInitialZelle(false);
                  setIsTransferModalOpen(true);
                }}
              />
            )}

            {activeTab === 'investments' && <InvestmentsView />}

            {activeTab === 'insurance' && <InsuranceView />}

            {activeTab === 'rewards' && <RewardsView />}

            {activeTab === 'member-services' && (
              <MemberServicesView
                user={user}
                onUpdateProfile={async (updated) => {
                  if (user) {
                    setUser({ ...user, ...updated });
                    try {
                      await fetch(`/api/users/${encodeURIComponent(user.id)}/profile`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(updated)
                      });
                    } catch {
                      // Local state already updated
                    }
                  }
                }}
              />
            )}
          </main>
        </div>
      )}

      {/* Floating Live Chat Widget */}
      <LiveChatWidget onEscalateToAdmin={() => setActiveTab('admin')} />

      {/* Interactive Modals */}
      <TransferModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        accounts={accounts}
        transferDestinations={transferDestinations}
        accountHolderName={user?.name}
        customerEmail={user?.email}
        initialToZelle={transferInitialZelle}
        onTransferSuccess={handleTransferSuccess}
      />

      <BillPayModal
        isOpen={isBillPayModalOpen}
        onClose={() => setIsBillPayModalOpen(false)}
        accounts={accounts}
        onBillPaySuccess={handleBillPaySuccess}
      />

      <MobileDepositModal
        isOpen={isMobileDepositModalOpen}
        onClose={() => setIsMobileDepositModalOpen(false)}
        accounts={accounts}
        onDepositSuccess={handleDepositSuccess}
      />

      <ManageCardsModal
        isOpen={isManageCardsModalOpen}
        onClose={() => setIsManageCardsModalOpen(false)}
        creditCard={creditCardAccount}
        onToggleLock={handleToggleCardLock}
      />

      <StatementModal
        isOpen={isStatementModalOpen}
        onClose={() => setIsStatementModalOpen(false)}
        accounts={accounts}
        transactions={transactions}
      />

      <NotificationsModal
        isOpen={isNotificationsModalOpen}
        onClose={() => setIsNotificationsModalOpen(false)}
        notifications={notifications}
        onMarkAllRead={() => setNotifications(prev => prev.map(n => ({ ...n, read: true })))}
      />

      <TransactionDetailModal
        transaction={selectedTxForModal}
        onClose={() => setSelectedTxForModal(null)}
        onDispute={(tx) => {
          setSelectedTxForModal(null);
          setDisputeNotice(
            `Simulated dispute opened for ${tx.description} (Ref: ${tx.reference}). USAA Fraud Protection team notified.`
          );
        }}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    </div>
  );
}
