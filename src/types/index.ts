export type AccountType = 'checking' | 'savings' | 'credit' | 'loan' | 'investment';

export interface User {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  role: 'customer' | 'admin';
  status: 'active' | 'pending_approval' | 'suspended';
  memberSince: string;
  phone: string;
  address: string;
  securityLevel: string;
  lastLogin: string;
}

export interface BankAccount {
  id: string;
  userId: string;
  name: string;
  accountNumber: string;
  fullAccountNumber: string;
  routingNumber?: string;
  type: AccountType;
  balance: number;
  availableBalance?: number;
  creditLimit?: number;
  balanceLabel: string;
  icon: 'checking' | 'savings' | 'credit' | 'loan' | 'investment';
  status: 'open' | 'pending_approval' | 'blocked' | 'locked' | 'closed';
  transferBlocked?: boolean;
  accountScope?: 'customer' | 'transfer_destination';
  createdBy?: 'customer' | 'admin';
  interestRate?: string;
  locked?: boolean;
  rewardsPoints?: number;
  dueDate?: string;
  minimumPayment?: number;
  originalAmount?: number;
  monthlyPayment?: number;
  nextDueDate?: string;
}

export interface Transaction {
  id: string;
  userId: string;
  accountId: string;
  date: string;
  rawDate: string;
  description: string;
  category: string;
  amount: number;
  type: 'credit' | 'debit';
  status: 'completed' | 'pending' | 'reversed' | 'cancelled' | 'failed';
  merchant: string;
  reference: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
  type: 'success' | 'info' | 'security' | 'warning';
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'agent';
  senderName: string;
  text: string;
  timestamp: string;
  isAgent: boolean;
  attachmentUrl?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
  ip: string;
}

export type ActiveTab =
  | 'home'
  | 'accounts'
  | 'transfers'
  | 'bill-pay'
  | 'mobile-deposit'
  | 'spending'
  | 'credit-cards'
  | 'loans'
  | 'investments'
  | 'insurance'
  | 'rewards'
  | 'member-services'
  | 'admin';
