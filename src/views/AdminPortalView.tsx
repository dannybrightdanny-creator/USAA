import React, { useState, useEffect } from 'react';
import {
  Users,
  CreditCard,
  ArrowLeftRight,
  MessageSquare,
  FileText,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Search,
  Plus,
  Edit,
  Send,
  Activity,
  ArrowRight,
  Clock,
  Lock,
  Unlock,
  Ban,
  DollarSign,
  MinusCircle,
  PlusCircle,
  AlertCircle,
  Building2,
  UserCheck
} from 'lucide-react';
import { User, BankAccount, Transaction, AuditLog, ChatMessage } from '../types';

interface AdminPortalViewProps {
  onExitAdmin: () => void;
}

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({ onExitAdmin }) => {
  const [adminTab, setAdminTab] = useState<'overview' | 'users' | 'accounts' | 'transactions' | 'support' | 'audit'>('overview');
  const [users, setUsers] = useState<User[]>([]);
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [searchUser, setSearchUser] = useState('');
  const [searchTx, setSearchTx] = useState('');
  const [txStatusFilter, setTxStatusFilter] = useState<'all' | 'pending' | 'completed' | 'reversed' | 'failed'>('all');
  const [accountScopeFilter, setAccountScopeFilter] = useState<'all' | 'customer' | 'transfer_destination' | 'pending_approval'>('all');
  const [replyText, setReplyText] = useState('');

  // Balance exact adjustment modal
  const [selectedAccForEdit, setSelectedAccForEdit] = useState<BankAccount | null>(null);
  const [newBalanceVal, setNewBalanceVal] = useState('');
  const [balanceEditReason, setBalanceEditReason] = useState('Admin Simulation Calibration');

  // Credit / Remove funds modal
  const [fundsModalAcc, setFundsModalAcc] = useState<BankAccount | null>(null);
  const [fundsOperation, setFundsOperation] = useState<'credit' | 'debit'>('credit');
  const [fundsAmount, setFundsAmount] = useState('250.00');
  const [fundsDescription, setFundsDescription] = useState('');

  // Create new account modal (Customer or Transfer Destination)
  const [isCreateAccModalOpen, setIsCreateAccModalOpen] = useState(false);
  const [newAccScope, setNewAccScope] = useState<'transfer_destination' | 'customer'>('transfer_destination');
  const [newAccUserId, setNewAccUserId] = useState('usr_danny');
  const [newAccName, setNewAccName] = useState('');
  const [newAccType, setNewAccType] = useState<'checking' | 'savings' | 'credit' | 'loan'>('checking');
  const [newAccBalance, setNewAccBalance] = useState('0.00');
  const [newAccNumber, setNewAccNumber] = useState('');
  const [newAccRouting, setNewAccRouting] = useState('314074269');
  const [newAccInitialStatus, setNewAccInitialStatus] = useState<'open' | 'pending_approval'>('open');

  // Create/Post transaction modal (for Admin creating pending or completed transaction directly)
  const [isPostTxModalOpen, setIsPostTxModalOpen] = useState(false);
  const [postTxAccountId, setPostTxAccountId] = useState('');
  const [postTxType, setPostTxType] = useState<'debit' | 'credit'>('debit');
  const [postTxStatus, setPostTxStatus] = useState<'pending' | 'completed' | 'failed'>('pending');
  const [postTxAmount, setPostTxAmount] = useState('150.00');
  const [postTxDescription, setPostTxDescription] = useState('');
  const [postTxMerchant, setPostTxMerchant] = useState('USAA Administrative Review');

  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [actionErrorMsg, setActionErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    try {
      const ts = Date.now();
      const [overviewRes, usersRes, accsRes, txRes, logsRes, msgsRes] = await Promise.all([
        fetch(`/api/admin/overview?_t=${ts}`, { cache: 'no-store' }).then(r => r.json()),
        fetch(`/api/admin/users?_t=${ts}`, { cache: 'no-store' }).then(r => r.json()),
        fetch(`/api/accounts?userId=all&_t=${ts}`, { cache: 'no-store' }).then(r => r.json()),
        fetch(`/api/transactions?userId=all&_t=${ts}`, { cache: 'no-store' }).then(r => r.json()),
        fetch(`/api/admin/audit-logs?_t=${ts}`, { cache: 'no-store' }).then(r => r.json()),
        fetch(`/api/support/messages?_t=${ts}`, { cache: 'no-store' }).then(r => r.json())
      ]);

      setStats(overviewRes);
      if (usersRes.users) setUsers(usersRes.users);
      if (accsRes.accounts) {
        setAccounts(accsRes.accounts);
        if (!postTxAccountId && accsRes.accounts.length > 0) {
          setPostTxAccountId(accsRes.accounts[0].id);
        }
      }
      if (txRes.transactions) setTransactions(txRes.transactions);
      if (logsRes.logs) setAuditLogs(logsRes.logs);
      if (msgsRes.messages) setMessages(msgsRes.messages);
    } catch (err) {
      console.error('Error loading admin data:', err);
    }
  };

  const notifySuccess = (msg: string) => {
    setActionErrorMsg(null);
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg((prev) => (prev === msg ? null : prev)), 4000);
    loadAdminData();
  };

  const notifyError = (msg: string) => {
    setActionSuccessMsg(null);
    setActionErrorMsg(msg);
    setTimeout(() => setActionErrorMsg((prev) => (prev === msg ? null : prev)), 5000);
  };

  const handleCreateAccount = async () => {
    if (!newAccName.trim()) {
      notifyError('Please enter an account name.');
      return;
    }
    try {
      const res = await fetch('/api/admin/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newAccName.trim(),
          type: newAccType,
          balance: parseFloat(newAccBalance) || 0,
          accountNumber: newAccNumber.trim(),
          routingNumber: newAccRouting.trim(),
          accountScope: newAccScope,
          userId: newAccScope === 'customer' ? newAccUserId : 'usr_admin',
          status: newAccScope === 'transfer_destination' ? 'open' : newAccInitialStatus
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        notifyError(data.error || 'Could not create account.');
        return;
      }
      setIsCreateAccModalOpen(false);
      setNewAccName('');
      setNewAccNumber('');
      notifySuccess(
        newAccScope === 'transfer_destination'
          ? `Created transfer destination account: ${data.account.name} (${data.account.accountNumber}). Customers can now send transfers to it.`
          : `Created customer account: ${data.account.name} (${data.account.accountNumber})`
      );
    } catch {
      notifyError('Network error while creating account.');
    }
  };

  const handleUpdateUserStatus = async (user: User, nextStatus: 'active' | 'suspended' | 'pending_approval') => {
    try {
      const res = await fetch(`/api/admin/users/${user.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || 'Could not update user status.');
        return;
      }
      notifySuccess(
        nextStatus === 'active'
          ? `Approved & activated ${user.name}${data.activatedAccounts ? ` (${data.activatedAccounts} pending account(s) activated)` : ''}.`
          : `Updated ${user.name} status to ${nextStatus.toUpperCase()}.`
      );
    } catch {
      notifyError('Failed to update user status.');
    }
  };

  const handleAccountControl = async (
    acc: BankAccount,
    action: 'approve' | 'block_account' | 'unblock_account' | 'block_transfers' | 'allow_transfers'
  ) => {
    try {
      const res = await fetch(`/api/admin/accounts/${acc.id}/controls`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || 'Account control action failed.');
        return;
      }
      const actionLabels: Record<typeof action, string> = {
        approve: `Approved & activated ${acc.name} (${acc.accountNumber}).`,
        block_account: `Blocked account ${acc.name} (${acc.accountNumber}).`,
        unblock_account: `Unblocked account ${acc.name} (${acc.accountNumber}).`,
        block_transfers: `Blocked outgoing transfers on ${acc.name} (${acc.accountNumber}).`,
        allow_transfers: `Re-enabled outgoing transfers on ${acc.name} (${acc.accountNumber}).`
      };
      notifySuccess(actionLabels[action]);
    } catch {
      notifyError('Network error executing account control.');
    }
  };

  const handleCommitFundsOperation = async () => {
    if (!fundsModalAcc) return;
    const amt = parseFloat(fundsAmount);
    if (isNaN(amt) || amt <= 0) {
      notifyError('Please enter an amount greater than $0.00.');
      return;
    }
    try {
      const res = await fetch(`/api/admin/accounts/${fundsModalAcc.id}/funds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operation: fundsOperation,
          amount: amt,
          description: fundsDescription.trim() || undefined
        })
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || 'Could not apply funds adjustment.');
        return;
      }
      const opWord = fundsOperation === 'credit' ? 'Credited' : 'Removed';
      const dirWord = fundsOperation === 'credit' ? 'to' : 'from';
      setFundsModalAcc(null);
      setFundsDescription('');
      notifySuccess(`${opWord} $${amt.toFixed(2)} ${dirWord} ${fundsModalAcc.name} (${fundsModalAcc.accountNumber}).`);
    } catch {
      notifyError('Network error while updating account funds.');
    }
  };

  const handleSaveBalanceAdjustment = async () => {
    if (!selectedAccForEdit) return;
    const parsedBalance = parseFloat(newBalanceVal);
    if (isNaN(parsedBalance)) return;
    try {
      const res = await fetch(`/api/admin/accounts/${selectedAccForEdit.id}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parsedBalance,
          reason: balanceEditReason
        })
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || 'Balance adjustment failed.');
        return;
      }
      setSelectedAccForEdit(null);
      notifySuccess(`Updated balance for ${selectedAccForEdit.name} to $${parsedBalance.toFixed(2)}`);
    } catch {
      notifyError('Failed to save balance adjustment.');
    }
  };

  const handleUpdateTxStatus = async (tx: Transaction, status: string) => {
    try {
      const res = await fetch(`/api/admin/transactions/${tx.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || 'Could not update transaction status.');
        return;
      }
      notifySuccess(`Transaction ${tx.reference} marked as ${status.toUpperCase()}`);
    } catch {
      notifyError('Failed to update transaction status.');
    }
  };

  const handlePostAdminTransaction = async () => {
    const amt = parseFloat(postTxAmount);
    if (!postTxAccountId || isNaN(amt) || amt <= 0) {
      notifyError('Select an account and enter an amount greater than $0.00.');
      return;
    }
    try {
      const res = await fetch('/api/admin/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: postTxAccountId,
          type: postTxType,
          status: postTxStatus,
          amount: amt,
          description: postTxDescription.trim() || undefined,
          merchant: postTxMerchant.trim() || undefined
        })
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || 'Could not post transaction.');
        return;
      }
      setIsPostTxModalOpen(false);
      setPostTxDescription('');
      notifySuccess(`Posted ${postTxStatus.toUpperCase()} transaction (${data.transaction?.reference}) for $${amt.toFixed(2)}.`);
    } catch {
      notifyError('Network error posting transaction.');
    }
  };

  const handleSendAdminReply = async () => {
    if (!replyText.trim()) return;
    try {
      await fetch('/api/support/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: replyText.trim(),
          isAgent: true,
          senderRole: 'admin',
          senderName: 'USAA Admin Supervisor (Sarah Jenkins)'
        })
      });
      setReplyText('');
      notifySuccess('Sent response to customer support thread.');
    } catch {
      notifyError('Failed to send reply.');
    }
  };

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(searchUser.toLowerCase()) ||
    u.email.toLowerCase().includes(searchUser.toLowerCase())
  );

  const filteredAccounts = accounts.filter(acc => {
    if (accountScopeFilter === 'pending_approval') return acc.status === 'pending_approval';
    if (accountScopeFilter === 'transfer_destination') return acc.accountScope === 'transfer_destination';
    if (accountScopeFilter === 'customer') return acc.accountScope !== 'transfer_destination';
    return true;
  });

  const filteredTxs = transactions.filter(t => {
    const matchesSearch =
      t.description.toLowerCase().includes(searchTx.toLowerCase()) ||
      t.reference.toLowerCase().includes(searchTx.toLowerCase()) ||
      t.merchant.toLowerCase().includes(searchTx.toLowerCase());
    const matchesStatus = txStatusFilter === 'all' || t.status === txStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const pendingApprovalsTotal =
    users.filter(u => u.status === 'pending_approval').length +
    accounts.filter(a => a.status === 'pending_approval').length;

  const customerUsers = users.filter(u => u.role === 'customer');
  const getOwnerName = (acc: BankAccount) => {
    if (acc.accountScope === 'transfer_destination') return 'Admin Transfer Destination';
    return users.find(u => u.id === acc.userId)?.name || acc.userId;
  };

  return (
    <div className="min-h-screen bg-[#F0F4F8] text-[#102D4F] -m-4 sm:-m-6 lg:-m-8">
      {/* Admin Top Header */}
      <div className="bg-[#051F37] text-white px-6 py-3.5 flex items-center justify-between border-b border-[#0d365c] shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-amber-500 text-slate-950 font-black flex items-center justify-center text-sm shadow">
            ADM
          </div>
          <div>
            <div className="text-base font-bold flex items-center gap-2">
              USAA Enterprise Supervision Portal
              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-400 text-slate-900 font-bold uppercase tracking-wider">
                Supervisor Controls
              </span>
            </div>
            <div className="text-xs text-slate-400">
              Logged in as Sarah Jenkins (Supervisor ID: USAA-SUP-8821)
            </div>
          </div>
        </div>

        <button
          onClick={onExitAdmin}
          className="px-3.5 py-1.5 bg-[#164C79] hover:bg-[#1f6199] text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
        >
          <span>Return to Customer View</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Admin Navigation Ribbon */}
      <div className="bg-white border-b border-slate-200 px-6 flex items-center gap-2 overflow-x-auto no-scrollbar shadow-xs">
        {[
          { id: 'overview', label: 'Overview', icon: Activity },
          { id: 'users', label: 'User Approvals & Directory', icon: Users, badge: users.filter(u => u.status === 'pending_approval').length },
          { id: 'accounts', label: 'Account Controls & Funds', icon: CreditCard, badge: accounts.filter(a => a.status === 'pending_approval').length },
          { id: 'transactions', label: 'Transaction Oversight', icon: ArrowLeftRight, badge: transactions.filter(t => t.status === 'pending').length },
          { id: 'support', label: 'Live Support Inbox', icon: MessageSquare },
          { id: 'audit', label: 'Audit Trail Logs', icon: FileText },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = adminTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setAdminTab(item.id as any)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                isActive
                  ? 'border-[#082F53] text-[#082F53] font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Action Banners */}
      {actionSuccessMsg && (
        <div className="max-w-7xl mx-auto px-6 mt-4">
          <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-xs font-semibold text-emerald-800 flex items-center gap-2 shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
        </div>
      )}

      {actionErrorMsg && (
        <div className="max-w-7xl mx-auto px-6 mt-4">
          <div className="p-3 bg-red-50 border border-red-300 rounded-lg text-xs font-semibold text-red-800 flex items-center gap-2 shadow-xs">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{actionErrorMsg}</span>
          </div>
        </div>
      )}

      {/* Admin Main Body */}
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* OVERVIEW TAB */}
        {adminTab === 'overview' && stats && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                <div className="text-xs text-slate-500 font-medium">Pending Approvals</div>
                <div className="text-2xl font-black text-amber-600 mt-1">{pendingApprovalsTotal}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {stats.pendingUsersCount || 0} Users · {stats.pendingAccountsCount || 0} Accounts
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                <div className="text-xs text-slate-500 font-medium">Customer Deposits</div>
                <div className="text-2xl font-black text-emerald-700 mt-1">
                  ${stats.totalSimulatedDeposits?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Checking & Savings</div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                <div className="text-xs text-slate-500 font-medium">Blocked / Restricted</div>
                <div className="text-2xl font-black text-red-600 mt-1">{stats.blockedAccountsCount || 0}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Account or Transfer Holds</div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                <div className="text-xs text-slate-500 font-medium">Destination & Pending Tx</div>
                <div className="text-2xl font-black text-[#1769C2] mt-1">
                  {stats.destinationAccountsCount || 0} / {stats.pendingTransactionsCount || 0}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Destination Accts · Pending Txs</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-[#102D4F]">Administrative Operations</h3>
                <div className="space-y-2 text-xs">
                  <button
                    onClick={() => setAdminTab('users')}
                    className="w-full text-left p-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 flex justify-between items-center transition-colors font-medium"
                  >
                    <span>Approve new customer registrations before activation ({users.filter(u => u.status === 'pending_approval').length} pending)</span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </button>
                  <button
                    onClick={() => setAdminTab('accounts')}
                    className="w-full text-left p-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 flex justify-between items-center transition-colors font-medium"
                  >
                    <span>Credit/remove funds, block accounts/transfers, or create destination accounts</span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </button>
                  <button
                    onClick={() => setAdminTab('transactions')}
                    className="w-full text-left p-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 flex justify-between items-center transition-colors font-medium"
                  >
                    <span>Pending transactions, approve, reverse, or decline transfers</span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </button>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-[#102D4F]">Latest Supervisory Audit Entries</h3>
                <div className="space-y-2 text-xs divide-y divide-slate-100">
                  {auditLogs.slice(0, 4).map((log) => (
                    <div key={log.id} className="pt-2 first:pt-0">
                      <div className="flex justify-between text-slate-400 text-[10px]">
                        <span>{log.actor}</span>
                        <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <div className="font-semibold text-slate-800 mt-0.5">{log.details}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* USERS TAB */}
        {adminTab === 'users' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h2 className="text-base font-bold text-[#102D4F]">Customer Registrations & Account Approval</h2>
                <p className="text-xs text-slate-500">Approve new customer registrations before they can sign in and become active.</p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchUser}
                  onChange={(e) => setSearchUser(e.target.value)}
                  placeholder="Search by name or email..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#082F53]"
                />
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#082F53] text-white">
                  <tr>
                    <th className="p-3">Customer Name</th>
                    <th className="p-3">Email & Username</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Member Since</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="p-3 font-semibold text-slate-900">{u.name}</td>
                      <td className="p-3 text-slate-600 font-mono text-[11px]">{u.email}</td>
                      <td className="p-3 capitalize font-medium">{u.role}</td>
                      <td className="p-3 text-slate-500">{u.memberSince}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : u.status === 'pending_approval'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {u.status === 'pending_approval' ? 'Pending Approval' : u.status}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-2 whitespace-nowrap">
                        {u.status === 'pending_approval' && (
                          <button
                            onClick={() => handleUpdateUserStatus(u, 'active')}
                            className="px-2.5 py-1 rounded text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            Approve Account
                          </button>
                        )}
                        {u.status !== 'active' && u.status !== 'pending_approval' && (
                          <button
                            onClick={() => handleUpdateUserStatus(u, 'active')}
                            className="px-2.5 py-1 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                          >
                            Activate
                          </button>
                        )}
                        {u.role !== 'admin' && u.status !== 'suspended' && (
                          <button
                            onClick={() => handleUpdateUserStatus(u, 'suspended')}
                            className="px-2.5 py-1 rounded text-xs font-semibold bg-red-100 text-red-800 hover:bg-red-200"
                          >
                            {u.status === 'pending_approval' ? 'Reject / Suspend' : 'Suspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ACCOUNTS TAB */}
        {adminTab === 'accounts' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="text-base font-bold text-[#102D4F]">Account Approvals, Security Controls &amp; Funds</h2>
                <p className="text-xs text-slate-500">
                  Approve new customer accounts, block accounts or outgoing transfers, credit or remove funds, and create destination accounts for customer transfers.
                </p>
              </div>
              <button
                onClick={() => {
                  setNewAccScope('transfer_destination');
                  setNewAccBalance('0.00');
                  setIsCreateAccModalOpen(true);
                }}
                className="px-3.5 py-2 bg-[#1769C2] hover:bg-[#1258a3] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Create Account / Destination</span>
              </button>
            </div>

            {/* Scope & Approval Filter */}
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold w-fit">
              {[
                { id: 'all', label: `All (${accounts.length})` },
                { id: 'pending_approval', label: `Pending Approval (${accounts.filter(a => a.status === 'pending_approval').length})` },
                { id: 'customer', label: `Customer Accounts (${accounts.filter(a => a.accountScope !== 'transfer_destination').length})` },
                { id: 'transfer_destination', label: `Transfer Destinations (${accounts.filter(a => a.accountScope === 'transfer_destination').length})` }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAccountScopeFilter(tab.id as any)}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    accountScopeFilter === tab.id
                      ? 'bg-white text-[#102D4F] shadow-xs'
                      : 'text-slate-600 hover:text-[#102D4F]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredAccounts.map((acc) => {
                const isBlocked = acc.status === 'blocked' || Boolean(acc.locked) || acc.status === 'locked';
                const isPending = acc.status === 'pending_approval';
                const isTransferBlocked = Boolean(acc.transferBlocked);
                const isDestination = acc.accountScope === 'transfer_destination';

                return (
                  <div
                    key={acc.id}
                    className={`p-4 rounded-xl border space-y-3 ${
                      isPending
                        ? 'border-amber-300 bg-amber-50/40'
                        : isBlocked
                        ? 'border-red-300 bg-red-50/30'
                        : isDestination
                        ? 'border-blue-200 bg-blue-50/30'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-[#102D4F]">{acc.name}</span>
                          {isDestination && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded uppercase">
                              <Building2 className="w-3 h-3" />
                              Transfer Destination
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 font-mono mt-0.5">
                          {acc.accountNumber} · Full: {acc.fullAccountNumber} · {getOwnerName(acc)}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-100 text-[#082F53] rounded uppercase shrink-0">
                        {acc.type}
                      </span>
                    </div>

                    {/* Status Badges */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          isPending
                            ? 'bg-amber-100 text-amber-800'
                            : isBlocked
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {isPending ? 'Pending Approval' : isBlocked ? 'Account Blocked' : 'Active / Open'}
                      </span>

                      {isTransferBlocked && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase bg-amber-100 text-amber-900">
                          Outgoing Transfers Blocked
                        </span>
                      )}
                    </div>

                    {/* Balance Row + Funds Actions */}
                    <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-slate-200/80">
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase font-bold">
                          {acc.type === 'loan' || acc.type === 'credit' ? 'Current Balance' : 'Available Balance'}
                        </div>
                        <div className="text-xl font-black text-[#102D4F] tabular-nums">
                          ${(acc.availableBalance ?? acc.balance).toFixed(2)}
                        </div>
                        {acc.type !== 'loan' &&
                          acc.type !== 'credit' &&
                          typeof acc.availableBalance === 'number' &&
                          Math.abs(acc.availableBalance - acc.balance) > 0.001 && (
                            <div className="text-[11px] text-amber-800 font-medium tabular-nums">
                              Ledger (Posted): ${acc.balance.toFixed(2)}
                            </div>
                          )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          onClick={() => {
                            setFundsModalAcc(acc);
                            setFundsOperation('credit');
                            setFundsAmount('250.00');
                            setFundsDescription('Administrative Funds Credit');
                          }}
                          className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold rounded-lg flex items-center gap-1"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          Credit Funds
                        </button>
                        <button
                          onClick={() => {
                            setFundsModalAcc(acc);
                            setFundsOperation('debit');
                            setFundsAmount('100.00');
                            setFundsDescription('Administrative Funds Removal');
                          }}
                          className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold rounded-lg flex items-center gap-1"
                        >
                          <MinusCircle className="w-3.5 h-3.5" />
                          Remove Funds
                        </button>
                        <button
                          onClick={() => {
                            setSelectedAccForEdit(acc);
                            setNewBalanceVal(acc.balance.toString());
                          }}
                          className="px-2.5 py-1.5 bg-[#082F53] hover:bg-[#103E6B] text-white text-[11px] font-semibold rounded-lg flex items-center gap-1"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          Set Balance
                        </button>
                      </div>
                    </div>

                    {/* Approval & Security Controls Row */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80">
                      {isPending && (
                        <button
                          onClick={() => handleAccountControl(acc, 'approve')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold rounded-md flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve Account
                        </button>
                      )}

                      {!isBlocked ? (
                        <button
                          onClick={() => handleAccountControl(acc, 'block_account')}
                          className="px-2.5 py-1 bg-red-100 hover:bg-red-200 text-red-800 text-[11px] font-semibold rounded-md flex items-center gap-1"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          Block Account
                        </button>
                      ) : (
                        <button
                          onClick={() => handleAccountControl(acc, 'unblock_account')}
                          className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[11px] font-semibold rounded-md flex items-center gap-1"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          Unblock Account
                        </button>
                      )}

                      {!isDestination && (
                        !isTransferBlocked ? (
                          <button
                            onClick={() => handleAccountControl(acc, 'block_transfers')}
                            className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-semibold rounded-md flex items-center gap-1"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Block Transfers
                          </button>
                        ) : (
                          <button
                            onClick={() => handleAccountControl(acc, 'allow_transfers')}
                            className="px-2.5 py-1 bg-blue-100 hover:bg-blue-200 text-[#082F53] text-[11px] font-semibold rounded-md flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Allow Transfers
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Create New Account Modal (Customer Account OR Transfer Destination Account) */}
            {isCreateAccModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-5 space-y-4 border border-slate-300">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                    <h3 className="text-sm font-bold text-[#102D4F]">
                      Create Account or Transfer Destination
                    </h3>
                    <button onClick={() => setIsCreateAccModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                      <XCircle className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Account Purpose / Scope</label>
                      <select
                        value={newAccScope}
                        onChange={(e) => setNewAccScope(e.target.value as 'transfer_destination' | 'customer')}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
                      >
                        <option value="transfer_destination">
                          Transfer Destination Account (Customers can send transfers to this account)
                        </option>
                        <option value="customer">
                          Customer Personal Account (Assign to customer profile)
                        </option>
                      </select>
                    </div>

                    {newAccScope === 'customer' && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Assign to Customer</label>
                          <select
                            value={newAccUserId}
                            onChange={(e) => setNewAccUserId(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                          >
                            {customerUsers.map(u => (
                              <option key={u.id} value={u.id}>{u.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Initial Status</label>
                          <select
                            value={newAccInitialStatus}
                            onChange={(e) => setNewAccInitialStatus(e.target.value as 'open' | 'pending_approval')}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                          >
                            <option value="open">Active / Open</option>
                            <option value="pending_approval">Pending Approval</option>
                          </select>
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Account / Bank Title</label>
                      <input
                        type="text"
                        value={newAccName}
                        onChange={(e) => setNewAccName(e.target.value)}
                        placeholder={
                          newAccScope === 'transfer_destination'
                            ? 'e.g. Treasury Settlement Clearing Acct or Vendor Escrow'
                            : 'e.g. Chase Total Checking or USAA Premier Savings'
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Account Type</label>
                        <select
                          value={newAccType}
                          onChange={(e) => setNewAccType(e.target.value as any)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                        >
                          <option value="checking">Checking</option>
                          <option value="savings">Savings</option>
                          <option value="credit">Credit Card</option>
                          <option value="loan">Loan</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Opening Balance ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={newAccBalance}
                          onChange={(e) => setNewAccBalance(e.target.value)}
                          placeholder="0.00"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Account Number</label>
                        <input
                          type="text"
                          value={newAccNumber}
                          onChange={(e) => setNewAccNumber(e.target.value)}
                          placeholder="e.g. 88392019"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Routing Number</label>
                        <input
                          type="text"
                          value={newAccRouting}
                          onChange={(e) => setNewAccRouting(e.target.value)}
                          placeholder="e.g. 314074269"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => setIsCreateAccModalOpen(false)}
                      className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCreateAccount}
                      className="px-4 py-1.5 bg-[#1769C2] hover:bg-[#1258a3] text-white font-bold text-xs rounded-lg shadow-xs"
                    >
                      Create Account
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Credit / Remove Funds Modal */}
            {fundsModalAcc && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-5 space-y-4 border border-slate-300">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h3 className="text-sm font-bold text-[#102D4F] flex items-center gap-1.5">
                      <DollarSign className="w-4 h-4 text-[#1769C2]" />
                      {fundsOperation === 'credit' ? 'Credit Funds to Account' : 'Remove Funds from Account'}
                    </h3>
                    <button onClick={() => setFundsModalAcc(null)} className="text-slate-400 hover:text-slate-600">
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <div className="font-bold text-[#102D4F]">{fundsModalAcc.name} ({fundsModalAcc.accountNumber})</div>
                    <div className="text-slate-500 mt-0.5">
                      Current Available: <strong>${(fundsModalAcc.availableBalance ?? fundsModalAcc.balance).toFixed(2)}</strong>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Amount ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={fundsAmount}
                        onChange={(e) => setFundsAmount(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Transaction Description / Reason</label>
                      <input
                        type="text"
                        value={fundsDescription}
                        onChange={(e) => setFundsDescription(e.target.value)}
                        placeholder={fundsOperation === 'credit' ? 'e.g. Promotional credit or wire adjustment' : 'e.g. Compliance hold removal or fee recovery'}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => setFundsModalAcc(null)}
                      className="px-3 py-1.5 text-xs text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCommitFundsOperation}
                      className={`px-4 py-1.5 text-white font-bold text-xs rounded-lg ${
                        fundsOperation === 'credit'
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-rose-600 hover:bg-rose-700'
                      }`}
                    >
                      {fundsOperation === 'credit' ? 'Credit Funds Now' : 'Remove Funds Now'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Balance Edit Modal */}
            {selectedAccForEdit && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-5 space-y-4 border border-slate-300">
                  <h3 className="text-sm font-bold text-[#102D4F]">
                    Set Balance: {selectedAccForEdit.name}
                  </h3>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">New Balance ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={newBalanceVal}
                      onChange={(e) => setNewBalanceVal(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Audit Reason</label>
                    <input
                      type="text"
                      value={balanceEditReason}
                      onChange={(e) => setBalanceEditReason(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      onClick={() => setSelectedAccForEdit(null)}
                      className="px-3 py-1.5 text-xs text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveBalanceAdjustment}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg"
                    >
                      Commit Balance Change
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TRANSACTIONS TAB */}
        {adminTab === 'transactions' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="text-base font-bold text-[#102D4F]">Transaction Oversight &amp; Pending Controls</h2>
                <p className="text-xs text-slate-500">
                  Place transactions into Pending status, approve pending items, reverse completed transfers, or post new pending transactions.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                <div className="relative flex-1 sm:w-56">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTx}
                    onChange={(e) => setSearchTx(e.target.value)}
                    placeholder="Search merchant, ref code..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  onClick={() => {
                    if (!postTxAccountId && accounts.length > 0) setPostTxAccountId(accounts[0].id);
                    setIsPostTxModalOpen(true);
                  }}
                  className="px-3 py-1.5 bg-[#1769C2] hover:bg-[#1258a3] text-white text-xs font-semibold rounded-lg flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Post Pending / Admin Tx
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold w-fit">
              {(['all', 'pending', 'completed', 'reversed', 'failed'] as const).map((statusKey) => (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setTxStatusFilter(statusKey)}
                  className={`px-3 py-1 rounded-md capitalize transition-colors ${
                    txStatusFilter === statusKey
                      ? 'bg-white text-[#102D4F] shadow-xs'
                      : 'text-slate-600 hover:text-[#102D4F]'
                  }`}
                >
                  {statusKey}
                </button>
              ))}
            </div>

            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#082F53] text-white">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Description</th>
                    <th className="p-3">Reference Code</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTxs.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="p-3 text-slate-500 whitespace-nowrap">{t.date}</td>
                      <td className="p-3 font-semibold text-slate-800">{t.description}</td>
                      <td className="p-3 font-mono text-[10px] text-slate-500">{t.reference}</td>
                      <td className={`p-3 font-bold tabular-nums ${t.amount > 0 ? 'text-[#16803D]' : 'text-[#102D4F]'}`}>
                        {t.amount > 0 ? '+' : '-'}${Math.abs(t.amount).toFixed(2)}
                      </td>
                      <td className="p-3 capitalize font-semibold">
                        <span className={`px-2 py-0.5 rounded text-[10px] ${
                          t.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : t.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : t.status === 'reversed'
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1 whitespace-nowrap">
                        {t.status !== 'completed' && (
                          <button
                            onClick={() => handleUpdateTxStatus(t, 'completed')}
                            className="px-2 py-1 text-[11px] bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded font-semibold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {t.status === 'pending' ? 'Approve' : 'Complete'}
                          </button>
                        )}
                        {t.status !== 'pending' && (
                          <button
                            onClick={() => handleUpdateTxStatus(t, 'pending')}
                            className="px-2 py-1 text-[11px] bg-amber-100 hover:bg-amber-200 text-amber-900 rounded font-semibold inline-flex items-center gap-1"
                          >
                            <Clock className="w-3 h-3" />
                            Set Pending
                          </button>
                        )}
                        {t.status !== 'reversed' && (
                          <button
                            onClick={() => handleUpdateTxStatus(t, 'reversed')}
                            className="px-2 py-1 text-[11px] bg-slate-200 hover:bg-slate-300 text-slate-800 rounded font-semibold inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Reverse
                          </button>
                        )}
                        {t.status !== 'failed' && (
                          <button
                            onClick={() => handleUpdateTxStatus(t, 'failed')}
                            className="px-2 py-1 text-[11px] bg-red-100 hover:bg-red-200 text-red-800 rounded font-semibold inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3 h-3" />
                            Fail
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Post Pending / Admin Transaction Modal */}
            {isPostTxModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-5 space-y-4 border border-slate-300">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                    <h3 className="text-sm font-bold text-[#102D4F]">Post Administrative Transaction</h3>
                    <button onClick={() => setIsPostTxModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                      <XCircle className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Target Account</label>
                      <select
                        value={postTxAccountId}
                        onChange={(e) => setPostTxAccountId(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                      >
                        {accounts.map(acc => (
                          <option key={acc.id} value={acc.id}>
                            {acc.name} ({acc.accountNumber}) — ${(acc.availableBalance ?? acc.balance).toFixed(2)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Type</label>
                        <select
                          value={postTxType}
                          onChange={(e) => setPostTxType(e.target.value as 'debit' | 'credit')}
                          className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                        >
                          <option value="debit">Debit (-)</option>
                          <option value="credit">Credit (+)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Status</label>
                        <select
                          value={postTxStatus}
                          onChange={(e) => setPostTxStatus(e.target.value as 'pending' | 'completed' | 'failed')}
                          className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                        >
                          <option value="pending">Pending</option>
                          <option value="completed">Completed</option>
                          <option value="failed">Failed</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Amount ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={postTxAmount}
                          onChange={(e) => setPostTxAmount(e.target.value)}
                          className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs font-bold"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Description</label>
                      <input
                        type="text"
                        value={postTxDescription}
                        onChange={(e) => setPostTxDescription(e.target.value)}
                        placeholder="e.g. Pending Wire Hold / ACH Verification"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Merchant / Institution</label>
                      <input
                        type="text"
                        value={postTxMerchant}
                        onChange={(e) => setPostTxMerchant(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => setIsPostTxModalOpen(false)}
                      className="px-3 py-1.5 text-xs text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handlePostAdminTransaction}
                      className="px-4 py-1.5 bg-[#1769C2] hover:bg-[#1258a3] text-white font-bold text-xs rounded-lg"
                    >
                      Post Transaction
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUPPORT TAB */}
        {adminTab === 'support' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#102D4F]">Live Chat Inbox &amp; Support Dispatch</h2>
              <p className="text-xs text-slate-500">Live conversations between customers and the support queue.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8 border border-slate-200 rounded-lg p-4 bg-slate-50 h-96 overflow-y-auto space-y-3">
                {messages.map((m) => {
                  const isCustomerEmergency = !m.isAgent && (
                    m.text.toLowerCase().includes('emergency') ||
                    m.text.toLowerCase().includes('fraud') ||
                    m.text.toLowerCase().includes('urgent') ||
                    m.text.toLowerCase().includes('hacked') ||
                    m.text.toLowerCase().includes('stolen')
                  );

                  return (
                    <div
                      key={m.id}
                      className={`p-3 rounded-lg text-xs ${
                        m.isAgent
                          ? 'bg-blue-100/70 border border-blue-200'
                          : isCustomerEmergency
                          ? 'bg-red-50 border border-red-300 shadow-xs'
                          : 'bg-white border border-slate-200 shadow-xs'
                      }`}
                    >
                      <div className="flex justify-between items-baseline text-[10px] text-slate-400 mb-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-800">{m.senderName}</span>
                          {isCustomerEmergency && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-100 text-red-700 uppercase tracking-wider">
                              Customer Emergency
                            </span>
                          )}
                        </div>
                        <span>{m.timestamp}</span>
                      </div>
                      <div className="text-slate-800">{m.text}</div>
                    </div>
                  );
                })}
              </div>

              <div className="md:col-span-4 bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-[#102D4F]">Reply as Administrator</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">Your response will appear immediately in the customer's chat widget.</p>
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type official support message..."
                    rows={4}
                    className="w-full mt-2 p-2.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <button
                  onClick={handleSendAdminReply}
                  className="w-full py-2 bg-[#082F53] hover:bg-[#103E6B] text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send Agent Response
                </button>
              </div>
            </div>
          </div>
        )}

        {/* AUDIT LOG TAB */}
        {adminTab === 'audit' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#102D4F]">Immutable System Audit Trail</h2>
              <p className="text-xs text-slate-500">Security event logging for all simulated transactions and admin actions.</p>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#082F53] text-white">
                  <tr>
                    <th className="p-3">Timestamp</th>
                    <th className="p-3">Actor</th>
                    <th className="p-3">Action Type</th>
                    <th className="p-3">Details</th>
                    <th className="p-3">Origin IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="p-3 text-slate-500">{new Date(log.timestamp).toLocaleString()}</td>
                      <td className="p-3 font-semibold text-slate-800">{log.actor}</td>
                      <td className="p-3 text-[#1769C2] font-bold">{log.action}</td>
                      <td className="p-3 font-sans text-xs text-slate-700">{log.details}</td>
                      <td className="p-3 text-slate-400">{log.ip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
