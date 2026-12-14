import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.resolve(DATA_DIR, 'db.json');
const OTP_HMAC_SECRET = process.env.OTP_SECRET || crypto.randomBytes(32).toString('hex');

interface PendingTransferOtp {
  id: string;
  codeHash: string;
  payloadDigest: string;
  userId: string;
  email: string;
  attempts: number;
  expiresAt: number;
}

const pendingTransferOtps = new Map<string, PendingTransferOtp>();

function hashOtpCode(code: string): string {
  return crypto.createHmac('sha256', OTP_HMAC_SECRET).update(code).digest('hex');
}

function verifyOtpHash(candidate: string, expectedHex: string): boolean {
  const candidateHex = hashOtpCode(candidate);
  const a = Buffer.from(candidateHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function buildTransferPayloadDigest(params: {
  fromAccountId: string;
  toAccountId?: string;
  amount: number;
  isExternal?: boolean;
  externalBankName?: string;
  externalAccountNumber?: string;
  deliverySpeed?: string;
}): string {
  const canonical = JSON.stringify({
    fromAccountId: String(params.fromAccountId || ''),
    toAccountId: String(params.toAccountId || ''),
    amountCents: Math.round(Number(params.amount) * 100),
    isExternal: Boolean(params.isExternal),
    externalBankName: String(params.externalBankName || '').trim(),
    externalAccountNumber: String(params.externalAccountNumber || '').trim(),
    deliverySpeed: String(params.deliverySpeed || 'immediate')
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

function maskEmailAddress(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(6, local.length - 2))}@${domain}`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanupExpiredOtps() {
  const now = Date.now();
  for (const [key, val] of pendingTransferOtps.entries()) {
    if (val.expiresAt <= now) {
      pendingTransferOtps.delete(key);
    }
  }
}

async function sendVerificationEmail(params: {
  to: string;
  customerName: string;
  otpCode: string;
  amount: number;
  fromAccountName: string;
  destinationSummary: string;
}): Promise<{ sent: boolean; provider?: string; notConfigured?: boolean; error?: string }> {
  const { to, customerName, otpCode, amount, fromAccountName, destinationSummary } = params;
  const subject = `USAA Security Code: ${otpCode} — Authorize $${amount.toFixed(2)} Transfer`;
  const textBody = `Hello ${customerName},\n\nYour USAA transfer verification code for $${amount.toFixed(2)} from ${fromAccountName} to ${destinationSummary} is: ${otpCode}\n\nThis code expires in 10 minutes. Never share this code with anyone.`;
  const htmlBody = `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #082F53; color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 18px;">USAA Transfer Security Verification</h2>
      </div>
      <div style="padding: 24px; color: #102D4F; background: #ffffff;">
        <p style="margin-top: 0; font-size: 14px;">Hello ${escapeHtml(customerName)},</p>
        <p style="font-size: 14px; line-height: 1.5;">Use the verification code below to authorize your transfer of <strong>$${amount.toFixed(2)}</strong> from <strong>${escapeHtml(fromAccountName)}</strong> to <strong>${escapeHtml(destinationSummary)}</strong>:</p>
        <div style="margin: 20px 0; padding: 16px; background: #F1F5F9; border-radius: 10px; text-align: center; font-size: 28px; font-weight: 800; letter-spacing: 8px; color: #082F53; font-family: monospace;">
          ${otpCode}
        </div>
        <p style="font-size: 12px; color: #475569; margin-bottom: 0;">This code expires in 10 minutes. Never share this code with anyone.</p>
      </div>
    </div>
  `;

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom = process.env.RESEND_FROM_EMAIL?.trim() || 'USAA Security <onboarding@resend.dev>';

  if (resendApiKey) {
    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [to],
          subject,
          html: htmlBody,
          text: textBody
        })
      });
      if (resendRes.ok) {
        return { sent: true, provider: 'resend' };
      }
      const errText = await resendRes.text();
      console.error('Resend email delivery error:', resendRes.status, errText);
      return { sent: false, error: `Email provider error (${resendRes.status}). Please verify RESEND_API_KEY and RESEND_FROM_EMAIL.` };
    } catch (err: any) {
      console.error('Resend network error:', err);
      return { sent: false, error: err?.message || 'Failed to connect to email provider.' };
    }
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.trim();

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass }
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM?.trim() || smtpUser,
        to,
        subject,
        text: textBody,
        html: htmlBody
      });
      return { sent: true, provider: 'smtp' };
    } catch (err: any) {
      console.error('SMTP email delivery error:', err);
      return { sent: false, error: err?.message || 'SMTP email delivery failed.' };
    }
  }

  if (gmailUser && gmailAppPassword) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: gmailUser, pass: gmailAppPassword }
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM?.trim() || gmailUser,
        to,
        subject,
        text: textBody,
        html: htmlBody
      });
      return { sent: true, provider: 'gmail' };
    } catch (err: any) {
      console.error('Gmail email delivery error:', err);
      return { sent: false, error: err?.message || 'Gmail email delivery failed.' };
    }
  }

  return {
    sent: false,
    notConfigured: true,
    error: 'Email delivery is not configured. Add RESEND_API_KEY or SMTP / Gmail credentials in app Secrets so security codes are sent strictly to the customer email address.'
  };
}

export interface DbUser {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  role: string;
  status: string;
  memberSince: string;
  phone: string;
  address: string;
  securityLevel: string;
  lastLogin: string;
}

export interface DbAccount {
  id: string;
  userId: string;
  name: string;
  accountNumber: string;
  fullAccountNumber: string;
  routingNumber?: string;
  type: string;
  balance: number;
  availableBalance?: number;
  creditLimit?: number;
  balanceLabel: string;
  icon: string;
  status: string;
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

export interface DbTransaction {
  id: string;
  userId: string;
  accountId: string;
  date: string;
  rawDate: string;
  description: string;
  category: string;
  amount: number;
  type: string;
  status: string;
  merchant: string;
  reference: string;
}

export interface DbNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
  type: string;
}

export interface DbMessage {
  id: string;
  sender: string;
  senderName: string;
  text: string;
  timestamp: string;
  isAgent: boolean;
}

export interface DbAuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
  ip: string;
}

export interface DatabaseSchema {
  users: DbUser[];
  accounts: DbAccount[];
  transactions: DbTransaction[];
  notifications: DbNotification[];
  messages: DbMessage[];
  auditLogs: DbAuditLog[];
}

// Initial seed data
const initialData: DatabaseSchema = {
  users: [
    {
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
    },
    {
      id: 'usr_admin',
      name: 'USAA Admin Supervisor',
      firstName: 'Sarah',
      lastName: 'Jenkins',
      email: 'admin@usaa.demo',
      username: 'usaa_admin',
      role: 'admin',
      status: 'active',
      memberSince: '2015',
      phone: '(210) 555-8821',
      address: 'USAA Federal Savings Bank HQ, San Antonio, TX',
      securityLevel: 'Administrator Tier 3',
      lastLogin: new Date().toISOString(),
    }
  ],
  accounts: [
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
  ],
  transactions: [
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
    },
    {
      id: 'tx_6',
      userId: 'usr_danny',
      accountId: 'acc_5678',
      date: 'Oct 18, 2026',
      rawDate: '2026-10-18T10:14:00Z',
      description: 'Transfer from Checking',
      category: 'Transfer',
      amount: 200.00,
      type: 'credit',
      status: 'completed',
      merchant: 'USAA Internal Transfer',
      reference: 'TRF-INT-3382910'
    },
    {
      id: 'tx_7',
      userId: 'usr_danny',
      accountId: 'acc_9010',
      date: 'Oct 20, 2026',
      rawDate: '2026-10-20T11:00:00Z',
      description: 'Payment Thank You - AutoPay',
      category: 'Payment',
      amount: -500.00,
      type: 'credit',
      status: 'completed',
      merchant: 'USAA Online Payment',
      reference: 'PMT-INT-1109482'
    }
  ],
  notifications: [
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
  ],
  messages: [
    {
      id: 'msg_1',
      sender: 'agent',
      senderName: 'USAA Virtual Assistant',
      text: 'Hello Danny! Welcome to USAA Member Support. How can we assist you with your accounts or simulated banking transactions today?',
      timestamp: '10:00 AM',
      isAgent: true
    }
  ],
  auditLogs: [
    {
      id: 'log_1',
      timestamp: new Date().toISOString(),
      actor: 'System Admin (Sarah Jenkins)',
      action: 'INITIALIZE_SIMULATION',
      details: 'Demo environment initialized with sample accounts and secure sandbox controls.',
      ip: '10.0.4.12'
    }
  ]
};

// Database loader and saver
function getDB(): DatabaseSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
      return initialData;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading DB file, using in-memory default:', err);
    return initialData;
  }
}

function saveDB(data: DatabaseSchema) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving DB file:', err);
  }
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // API Routes
  // 1. Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'healthy',
      mode: 'DEMO BANKING ENVIRONMENT',
      simulated: true,
      serverTime: new Date().toISOString()
    });
  });

  // 2. Auth login
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { username, demoRole } = req.body;
    const db = getDB();

    if (demoRole === 'admin' || username === 'admin@usaa.demo' || username === 'usaa_admin') {
      const adminUser = db.users.find((u: DbUser) => u.role === 'admin') || db.users[1];
      return res.json({ success: true, user: adminUser, token: 'demo-token-admin' });
    }

    if (demoRole === 'customer') {
      const demoCustomer = db.users.find((u: DbUser) => u.id === 'usr_danny') || db.users[0];
      if (demoCustomer.status === 'pending_approval') {
        return res.status(403).json({ error: 'This customer account is pending administrator approval before becoming active.' });
      }
      if (demoCustomer.status === 'suspended') {
        return res.status(403).json({ error: 'This demo account is currently suspended. Please contact an administrator.' });
      }
      return res.json({ success: true, user: demoCustomer, token: `demo-token-${demoCustomer.id}` });
    }

    const matchedUser = db.users.find((u: DbUser) =>
      u.username?.toLowerCase() === username?.toLowerCase() ||
      u.email?.toLowerCase() === username?.toLowerCase()
    );

    if (!matchedUser) {
      return res.status(401).json({ error: 'Invalid username or email address.' });
    }

    if (matchedUser.status === 'pending_approval') {
      return res.status(403).json({
        error: 'Your new account is awaiting administrator approval before it can become active.'
      });
    }

    if (matchedUser.status === 'suspended') {
      return res.status(403).json({ error: 'This demo account is currently suspended. Please contact an administrator.' });
    }

    res.json({ success: true, user: matchedUser, token: `demo-token-${matchedUser.id}` });
  });

  // 3. Auth registration (starts in pending_approval until Admin approves)
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { firstName, lastName, email, phone, username } = req.body;
    const db = getDB();

    if (!firstName?.trim() || !lastName?.trim() || !email?.trim()) {
      return res.status(400).json({ error: 'First name, last name, and email address are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedUsername = String(username || normalizedEmail.split('@')[0]).trim().toLowerCase();

    const existing = db.users.find(
      (u: DbUser) => u.email.toLowerCase() === normalizedEmail || u.username.toLowerCase() === normalizedUsername
    );
    if (existing) {
      return res.status(400).json({ error: 'User with this email or username already exists' });
    }

    const nowTs = Date.now();
    const newUserId = `usr_${nowTs}`;
    const newUser: DbUser = {
      id: newUserId,
      name: `${firstName.trim()} ${lastName.trim()}`,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: String(email).trim(),
      username: username?.trim() || normalizedEmail.split('@')[0],
      role: 'customer',
      status: 'pending_approval',
      memberSince: '2026',
      phone: phone || '(555) 000-0000',
      address: 'Fictional Demo Address, TX 78288',
      securityLevel: 'Standard 2FA Demo',
      lastLogin: new Date().toISOString(),
    };

    const chkDigits = Math.floor(1000 + Math.random() * 9000);
    const savDigits = Math.floor(1000 + Math.random() * 9000);

    const newCheckingAcc: DbAccount = {
      id: `acc_chk_${String(nowTs).slice(-5)}`,
      userId: newUserId,
      name: 'USAA Checking',
      accountNumber: `•••• ${chkDigits}`,
      fullAccountNumber: `210984${chkDigits}`,
      routingNumber: '314074269',
      type: 'checking',
      balance: 1000.00,
      availableBalance: 1000.00,
      balanceLabel: 'Available balance',
      icon: 'checking',
      status: 'pending_approval',
      accountScope: 'customer',
      createdBy: 'customer',
      interestRate: '0.05%'
    };

    const newSavingsAcc: DbAccount = {
      id: `acc_sav_${String(nowTs + 1).slice(-5)}`,
      userId: newUserId,
      name: 'USAA Savings',
      accountNumber: `•••• ${savDigits}`,
      fullAccountNumber: `210984${savDigits}`,
      routingNumber: '314074269',
      type: 'savings',
      balance: 2500.00,
      availableBalance: 2500.00,
      balanceLabel: 'Available balance',
      icon: 'savings',
      status: 'pending_approval',
      accountScope: 'customer',
      createdBy: 'customer',
      interestRate: '4.25% APY'
    };

    const welcomeTx: DbTransaction = {
      id: `tx_${nowTs}`,
      userId: newUserId,
      accountId: newCheckingAcc.id,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      rawDate: new Date().toISOString(),
      description: 'Demo Account Opening Credit',
      category: 'Deposit',
      amount: 1000.00,
      type: 'credit',
      status: 'pending',
      merchant: 'USAA Federal Savings Bank',
      reference: `DEP-INIT-${chkDigits}`
    };

    db.users.push(newUser);
    db.accounts.push(newCheckingAcc, newSavingsAcc);
    db.transactions.push(welcomeTx);
    db.auditLogs.unshift({
      id: `log_${nowTs}`,
      timestamp: new Date().toISOString(),
      actor: `User Registration (${newUser.name})`,
      action: 'USER_REGISTERED_PENDING_APPROVAL',
      details: `New customer registration submitted for ${newUser.name} (${newUser.email}). Awaiting administrator approval.`,
      ip: '127.0.0.1'
    });

    saveDB(db);
    res.json({
      success: true,
      pendingApproval: true,
      user: newUser,
      message: 'Your registration was submitted! An administrator must approve your new account in the Admin Portal before it becomes active.'
    });
  });

  // 3b. Customer requests a new bank account (starts in pending_approval until Admin approves)
  app.post('/api/accounts/request', (req: Request, res: Response) => {
    const { userId, name, type, initialDeposit } = req.body || {};
    const db = getDB();
    const targetUserId = userId || 'usr_danny';
    const owner = db.users.find((u: DbUser) => u.id === targetUserId);
    if (!owner) {
      return res.status(404).json({ error: 'Customer profile not found.' });
    }

    const allowedTypes = new Set(['checking', 'savings']);
    const accType = allowedTypes.has(type) ? type : 'checking';
    const cleanName = String(name || (accType === 'savings' ? 'USAA Savings' : 'USAA Checking')).trim().slice(0, 60);
    const depositAmount = Math.max(0, Math.round((parseFloat(initialDeposit) || 0) * 100) / 100);
    const digits = Math.floor(1000 + Math.random() * 9000);
    const nowTs = Date.now();

    const pendingAccount: DbAccount = {
      id: `acc_${nowTs}`,
      userId: targetUserId,
      name: cleanName,
      accountNumber: `•••• ${digits}`,
      fullAccountNumber: `210984${digits}`,
      routingNumber: '314074269',
      type: accType,
      balance: depositAmount,
      availableBalance: depositAmount,
      balanceLabel: 'Pending approval',
      icon: accType,
      status: 'pending_approval',
      accountScope: 'customer',
      createdBy: 'customer',
      interestRate: accType === 'savings' ? '4.25% APY' : '0.05%'
    };

    db.accounts.push(pendingAccount);
    db.notifications.unshift({
      id: `notif_${nowTs}`,
      userId: targetUserId,
      title: 'New Account Request Submitted',
      message: `Your new ${cleanName} (${pendingAccount.accountNumber}) is pending administrator approval before activation.`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      read: false,
      type: 'info'
    });
    db.auditLogs.unshift({
      id: `log_${nowTs}`,
      timestamp: new Date().toISOString(),
      actor: `Customer (${owner.name})`,
      action: 'CUSTOMER_ACCOUNT_REQUESTED',
      details: `${owner.name} created new ${accType} account "${cleanName}" (${pendingAccount.accountNumber}) awaiting admin approval.`,
      ip: '127.0.0.1'
    });

    saveDB(db);
    const userAccounts = db.accounts.filter(
      (a: DbAccount) => a.userId === targetUserId && a.accountScope !== 'transfer_destination'
    );
    res.json({
      success: true,
      account: pendingAccount,
      accounts: userAccounts,
      message: `${cleanName} created and queued for administrator approval.`
    });
  });

  // 4. Accounts list
  app.get('/api/accounts', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const userId = (req.query.userId as string) || 'usr_danny';
    const db = getDB();
    if (userId === 'all') {
      return res.json({ accounts: db.accounts });
    }
    const userAccounts = db.accounts.filter(
      (a: DbAccount) => a.userId === userId && a.accountScope !== 'transfer_destination'
    );
    const transferDestinations = db.accounts.filter(
      (a: DbAccount) => a.accountScope === 'transfer_destination' && a.status === 'open'
    );
    res.json({
      accounts: userAccounts,
      transferDestinations
    });
  });

  // 5. Transactions list
  app.get('/api/transactions', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const userId = (req.query.userId as string) || 'usr_danny';
    const accountId = req.query.accountId as string;
    const search = (req.query.q as string || '').toLowerCase();
    const db = getDB();

    let txs = db.transactions.filter(
      (t: DbTransaction) => t.userId === userId || userId === 'all' || userId === 'usr_admin'
    );
    if (txs.length === 0 && db.transactions.length > 0 && !req.query.userId) {
      txs = db.transactions;
    }
    if (accountId) {
      txs = txs.filter((t: DbTransaction) => t.accountId === accountId);
    }
    if (search) {
      txs = txs.filter((t: DbTransaction) =>
        t.description.toLowerCase().includes(search) ||
        t.category.toLowerCase().includes(search) ||
        t.merchant.toLowerCase().includes(search)
      );
    }

    res.json({ transactions: txs });
  });

  // 5b. Update member profile contact details (email/phone/address)
  app.patch('/api/users/:id/profile', (req: Request, res: Response) => {
    const { id } = req.params;
    const { email, phone, address } = req.body || {};
    const db = getDB();
    const user = db.users.find((u: DbUser) => u.id === id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (typeof email === 'string' && email.trim()) {
      const trimmedEmail = email.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        return res.status(400).json({ error: 'Please provide a valid email address.' });
      }
      user.email = trimmedEmail;
    }
    if (typeof phone === 'string' && phone.trim()) {
      user.phone = phone.trim().slice(0, 40);
    }
    if (typeof address === 'string' && address.trim()) {
      user.address = address.trim().slice(0, 200);
    }

    saveDB(db);
    res.json({ success: true, user });
  });

  // 6a. Request Email Verification Code before completing a transfer (NEVER expose code in API response or transfer UI)
  app.post('/api/transfers/request-code', async (req: Request, res: Response) => {
    cleanupExpiredOtps();
    const {
      fromAccountId,
      toAccountId,
      amount,
      isExternal,
      recipientName,
      externalBankName,
      externalAccountNumber,
      deliverySpeed
    } = req.body || {};

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Please enter a valid transfer amount.' });
    }

    const db = getDB();
    const fromAcc = db.accounts.find((a: DbAccount) => a.id === fromAccountId);
    if (!fromAcc) {
      return res.status(404).json({ error: 'Source account not found.' });
    }

    if (fromAcc.status === 'pending_approval') {
      return res.status(403).json({
        error: `${fromAcc.name} is pending administrator approval and cannot send transfers until approved.`
      });
    }

    if (fromAcc.status === 'blocked' || fromAcc.locked || fromAcc.status === 'locked' || fromAcc.status === 'closed') {
      return res.status(403).json({
        error: `${fromAcc.name} is currently ${fromAcc.status === 'blocked' ? 'blocked' : fromAcc.locked ? 'locked' : fromAcc.status}. Transfers are disabled.`
      });
    }

    if (fromAcc.transferBlocked) {
      return res.status(403).json({
        error: `Outgoing transfers are currently blocked on ${fromAcc.name}. Please contact an administrator.`
      });
    }

    if (!isExternal && !externalBankName && fromAccountId === toAccountId) {
      return res.status(400).json({ error: 'Source and destination accounts must be different.' });
    }

    if (!isExternal && !externalBankName && toAccountId) {
      const toAcc = db.accounts.find((a: DbAccount) => a.id === toAccountId);
      if (!toAcc) {
        return res.status(404).json({ error: 'Destination account not found.' });
      }
      if (toAcc.status === 'pending_approval' || toAcc.status === 'blocked' || toAcc.status === 'closed') {
        return res.status(403).json({
          error: `Destination account ${toAcc.name} is currently ${toAcc.status.replace('_', ' ')} and cannot receive transfers.`
        });
      }
    }

    const owner = db.users.find((u: DbUser) => u.id === fromAcc.userId) || db.users[0];
    const customerEmail = owner?.email || 'dannybrightdanny@gmail.com';
    const customerName = owner?.firstName || owner?.name || 'Member';

    const otpCode = String(crypto.randomInt(100000, 1000000));
    const verificationId = crypto.randomUUID();
    const expiresInSeconds = 600;
    const payloadDigest = buildTransferPayloadDigest({
      fromAccountId,
      toAccountId,
      amount: numAmount,
      isExternal,
      externalBankName,
      externalAccountNumber,
      deliverySpeed
    });

    pendingTransferOtps.set(verificationId, {
      id: verificationId,
      codeHash: hashOtpCode(otpCode),
      payloadDigest,
      userId: fromAcc.userId,
      email: customerEmail,
      attempts: 0,
      expiresAt: Date.now() + expiresInSeconds * 1000
    });

    const destinationSummary = externalBankName
      ? `${externalBankName} (${recipientName || 'External Recipient'})`
      : isExternal
      ? `Zelle® (${recipientName || 'Recipient'})`
      : db.accounts.find((a: DbAccount) => a.id === toAccountId)?.name || 'USAA Account';

    const emailResult = await sendVerificationEmail({
      to: customerEmail,
      customerName,
      otpCode,
      amount: numAmount,
      fromAccountName: fromAcc.name,
      destinationSummary
    });

    if (!emailResult.sent) {
      pendingTransferOtps.delete(verificationId);
      db.auditLogs.unshift({
        id: `log_${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: `Customer (${fromAcc.accountNumber})`,
        action: 'TRANSFER_OTP_EMAIL_FAILED',
        details: `Could not deliver transfer verification code to ${maskEmailAddress(customerEmail)}: ${emailResult.error || 'Email delivery unavailable'}.`,
        ip: '127.0.0.1'
      });
      saveDB(db);
      return res.status(emailResult.notConfigured ? 503 : 502).json({
        error: emailResult.error || 'Unable to send verification code to customer email address.',
        emailDeliveryFailed: true
      });
    }

    db.notifications.unshift({
      id: `notif_${Date.now()}`,
      userId: fromAcc.userId,
      title: 'Transfer Verification Code Sent',
      message: `A 6-digit security code was emailed to ${maskEmailAddress(customerEmail)} to authorize your $${numAmount.toFixed(2)} transfer to ${destinationSummary}.`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      read: false,
      type: 'security'
    });

    db.auditLogs.unshift({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: `Customer (${fromAcc.accountNumber})`,
      action: 'TRANSFER_OTP_ISSUED',
      details: `Sent 6-digit verification code exclusively to ${maskEmailAddress(customerEmail)} via ${emailResult.provider} for $${numAmount.toFixed(2)} transfer.`,
      ip: '127.0.0.1'
    });

    saveDB(db);

    res.json({
      success: true,
      verificationId,
      email: customerEmail,
      maskedEmail: maskEmailAddress(customerEmail),
      expiresInSeconds,
      provider: emailResult.provider
    });
  });

  // 6. Transfer money (requires verified email OTP code)
  app.post('/api/transfers', (req: Request, res: Response) => {
    cleanupExpiredOtps();
    const {
      fromAccountId,
      toAccountId,
      amount,
      scheduledDate,
      isExternal,
      recipientName,
      externalBankName,
      externalAccountNumber,
      deliverySpeed,
      verificationId,
      verificationCode
    } = req.body;
    const numAmount = parseFloat(amount);
    const failRef = `TRF-FAIL-${Math.floor(100000 + Math.random() * 900000)}`;

    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({
        error: 'Please enter a valid transfer amount.',
        status: 'failed',
        reference: failRef
      });
    }

    if (!verificationId || !verificationCode || String(verificationCode).trim().length !== 6) {
      return res.status(400).json({
        error: 'Please enter the 6-digit verification code sent to your email address.',
        codeError: true
      });
    }

    const otpRecord = pendingTransferOtps.get(String(verificationId));
    if (!otpRecord || otpRecord.expiresAt <= Date.now()) {
      if (otpRecord) pendingTransferOtps.delete(String(verificationId));
      return res.status(400).json({
        error: 'Your verification code has expired. Please request a new code.',
        codeError: true,
        expired: true
      });
    }

    const expectedDigest = buildTransferPayloadDigest({
      fromAccountId,
      toAccountId,
      amount: numAmount,
      isExternal,
      externalBankName,
      externalAccountNumber,
      deliverySpeed
    });

    if (otpRecord.payloadDigest !== expectedDigest) {
      return res.status(400).json({
        error: 'Transfer details changed after the code was issued. Please request a new verification code.',
        codeError: true
      });
    }

    const normalizedCode = String(verificationCode).trim();
    if (!verifyOtpHash(normalizedCode, otpRecord.codeHash)) {
      otpRecord.attempts += 1;
      if (otpRecord.attempts >= 5) {
        pendingTransferOtps.delete(String(verificationId));
        return res.status(400).json({
          error: 'Too many incorrect code attempts. Please request a new verification code.',
          codeError: true,
          maxAttemptsReached: true
        });
      }
      return res.status(400).json({
        error: `Incorrect verification code. Please check your email and try again (${5 - otpRecord.attempts} attempts remaining).`,
        codeError: true
      });
    }

    // Consume single-use verification token once verified
    pendingTransferOtps.delete(String(verificationId));

    const db = getDB();
    const fromAcc = db.accounts.find((a: DbAccount) => a.id === fromAccountId);

    if (!fromAcc) {
      return res.status(404).json({
        error: 'Source account not found.',
        status: 'failed',
        reference: failRef
      });
    }

    db.auditLogs.unshift({
      id: `log_${Date.now()}_otp`,
      timestamp: new Date().toISOString(),
      actor: `Customer (${fromAcc.accountNumber})`,
      action: 'TRANSFER_OTP_VERIFIED',
      details: `Email security verification succeeded for ${maskEmailAddress(otpRecord.email)} prior to executing $${numAmount.toFixed(2)} transfer.`,
      ip: '127.0.0.1'
    });

    const dateStr =
      scheduledDate ||
      new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const isAnyBankTransfer = Boolean(externalBankName || externalAccountNumber);
    let destinationLabel = 'Account';
    let merchantLabel = 'USAA Internal Transfer';

    if (isExternal && !isAnyBankTransfer) {
      destinationLabel = `Zelle® to ${recipientName || 'External'}`;
      merchantLabel = 'Zelle® Transfer';
    } else if (isAnyBankTransfer) {
      const maskedAcct = externalAccountNumber ? `•••• ${String(externalAccountNumber).slice(-4)}` : '';
      destinationLabel = `Transfer to ${externalBankName || 'External Bank'} (${maskedAcct}) - ${recipientName || 'Recipient'}`;
      merchantLabel = externalBankName ? `${externalBankName} Wire/ACH` : 'External Bank Transfer';
    } else {
      const targetInternal = db.accounts.find((a: DbAccount) => a.id === toAccountId);
      destinationLabel = `Transfer to ${targetInternal?.name || 'Account'}`;
    }

    const recordFailedAttempt = (reason: string) => {
      const failedTx: DbTransaction = {
        id: `tx_${Date.now()}_fail`,
        userId: fromAcc.userId,
        accountId: fromAcc.id,
        date: dateStr,
        rawDate: new Date().toISOString(),
        description: destinationLabel,
        category: 'Transfer',
        amount: -numAmount,
        type: 'debit',
        status: 'failed',
        merchant: merchantLabel,
        reference: failRef
      };
      db.transactions.unshift(failedTx);
      db.auditLogs.unshift({
        id: `log_${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: `Customer (${fromAcc.accountNumber})`,
        action: 'SIMULATED_TRANSFER_FAILED',
        details: `Declined $${numAmount.toFixed(2)} transfer from ${fromAcc.name}: ${reason}. Ref: ${failRef}`,
        ip: '127.0.0.1'
      });
      saveDB(db);
      return failedTx;
    };

    const userAccountsAfterFail = db.accounts.filter(
      (a: DbAccount) => a.userId === fromAcc.userId && a.accountScope !== 'transfer_destination'
    );

    if (fromAcc.status === 'pending_approval') {
      const reason = `Account ${fromAcc.name} is pending administrator approval and cannot send transfers yet.`;
      const failedTx = recordFailedAttempt(reason);
      return res.status(403).json({
        error: reason,
        status: 'failed',
        reference: failRef,
        transaction: failedTx,
        accounts: userAccountsAfterFail,
        transactions: db.transactions.filter((t: DbTransaction) => t.userId === fromAcc.userId)
      });
    }

    if (fromAcc.status === 'blocked' || fromAcc.locked || fromAcc.status === 'locked' || fromAcc.status === 'closed') {
      const statusText = fromAcc.status === 'blocked' ? 'blocked' : fromAcc.locked ? 'locked' : fromAcc.status;
      const reason = `Account ${fromAcc.name} is currently ${statusText}. Transfer declined.`;
      const failedTx = recordFailedAttempt(reason);
      return res.status(403).json({
        error: reason,
        status: 'failed',
        reference: failRef,
        transaction: failedTx,
        accounts: userAccountsAfterFail,
        transactions: db.transactions.filter((t: DbTransaction) => t.userId === fromAcc.userId)
      });
    }

    if (fromAcc.transferBlocked) {
      const reason = `Outgoing transfers are currently blocked on ${fromAcc.name}. Please contact an administrator.`;
      const failedTx = recordFailedAttempt(reason);
      return res.status(403).json({
        error: reason,
        status: 'failed',
        reference: failRef,
        transaction: failedTx,
        accounts: userAccountsAfterFail,
        transactions: db.transactions.filter((t: DbTransaction) => t.userId === fromAcc.userId)
      });
    }

    if (toAccountId && !isExternal && !isAnyBankTransfer) {
      const targetCheck = db.accounts.find((a: DbAccount) => a.id === toAccountId);
      if (!targetCheck || targetCheck.status === 'blocked' || targetCheck.status === 'pending_approval' || targetCheck.status === 'closed') {
        const reason = targetCheck
          ? `Destination account ${targetCheck.name} is currently ${targetCheck.status.replace('_', ' ')} and cannot receive transfers.`
          : 'Destination account not found.';
        const failedTx = recordFailedAttempt(reason);
        return res.status(400).json({
          error: reason,
          status: 'failed',
          reference: failRef,
          transaction: failedTx,
          accounts: userAccountsAfterFail,
          transactions: db.transactions.filter((t: DbTransaction) => t.userId === fromAcc.userId)
        });
      }
    }

    const currentAvailable = fromAcc.availableBalance ?? fromAcc.balance;
    if (fromAcc.type !== 'credit' && currentAvailable < numAmount) {
      const reason = `Insufficient funds in ${fromAcc.name} (Available: $${currentAvailable.toFixed(2)}).`;
      const failedTx = recordFailedAttempt(reason);
      return res.status(400).json({
        error: reason,
        status: 'failed',
        reference: failRef,
        transaction: failedTx,
        accounts: userAccountsAfterFail,
        transactions: db.transactions.filter((t: DbTransaction) => t.userId === fromAcc.userId)
      });
    }

    if (fromAcc.type === 'credit') {
      const creditLimit = fromAcc.creditLimit || 15000;
      if (fromAcc.balance + numAmount > creditLimit) {
        const reason = `Transfer exceeds available credit limit ($${(creditLimit - fromAcc.balance).toFixed(2)}).`;
        const failedTx = recordFailedAttempt(reason);
        return res.status(400).json({
          error: reason,
          status: 'failed',
          reference: failRef,
          transaction: failedTx,
          accounts: userAccountsAfterFail,
          transactions: db.transactions.filter((t: DbTransaction) => t.userId === fromAcc.userId)
        });
      }
    }

    const txStatus: 'completed' | 'pending' = deliverySpeed === 'standard' ? 'pending' : 'completed';

    // Always deduct from available balance for outgoing transactions (both immediate/completed and pending)
    if (fromAcc.type === 'credit') {
      if (txStatus === 'completed') {
        fromAcc.balance = Math.round((fromAcc.balance + numAmount) * 100) / 100;
      }
    } else {
      const baseAvailable = fromAcc.availableBalance ?? fromAcc.balance;
      fromAcc.availableBalance = Math.round((baseAvailable - numAmount) * 100) / 100;
      if (txStatus === 'completed') {
        fromAcc.balance = Math.round((fromAcc.balance - numAmount) * 100) / 100;
      }
    }

    const refCode = `TRF-DEMO-${Math.floor(100000 + Math.random() * 900000)}`;

    const debitTx: DbTransaction = {
      id: `tx_${Date.now()}_deb`,
      userId: fromAcc.userId,
      accountId: fromAcc.id,
      date: dateStr,
      rawDate: new Date().toISOString(),
      description: destinationLabel,
      category: 'Transfer',
      amount: -numAmount,
      type: 'debit',
      status: txStatus,
      merchant: merchantLabel,
      reference: refCode
    };
    db.transactions.unshift(debitTx);

    // Credit destination if internal or admin-created transfer destination account
    if (toAccountId && !isExternal && !isAnyBankTransfer) {
      const toAcc = db.accounts.find((a: DbAccount) => a.id === toAccountId);
      if (toAcc) {
        if (txStatus === 'completed') {
          if (toAcc.type === 'loan' || toAcc.type === 'credit') {
            toAcc.balance = Math.max(0, Math.round((toAcc.balance - numAmount) * 100) / 100);
          } else {
            const toBaseAvailable = toAcc.availableBalance ?? toAcc.balance;
            toAcc.balance = Math.round((toAcc.balance + numAmount) * 100) / 100;
            toAcc.availableBalance = Math.round((toBaseAvailable + numAmount) * 100) / 100;
          }
        }

        const creditTx: DbTransaction = {
          id: `tx_${Date.now()}_crd`,
          userId: toAcc.userId,
          accountId: toAcc.id,
          date: dateStr,
          rawDate: new Date().toISOString(),
          description: `Transfer from ${fromAcc.name}`,
          category: 'Transfer',
          amount: numAmount,
          type: 'credit',
          status: txStatus,
          merchant: toAcc.accountScope === 'transfer_destination' ? 'Destination Account Credit' : 'USAA Internal Transfer',
          reference: refCode
        };
        db.transactions.unshift(creditTx);
      }
    }

    // Add audit log
    db.auditLogs.unshift({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: `Customer (${fromAcc.accountNumber})`,
      action: txStatus === 'pending' ? 'SIMULATED_TRANSFER_PENDING' : 'SIMULATED_TRANSFER',
      details: `${txStatus === 'pending' ? 'Initiated pending' : 'Transferred'} $${numAmount.toFixed(2)} from ${fromAcc.name}. Ref: ${refCode}`,
      ip: '127.0.0.1'
    });

    saveDB(db);

    const updatedAccounts = db.accounts.filter(
      (a: DbAccount) => a.userId === fromAcc.userId && a.accountScope !== 'transfer_destination'
    );
    const updatedDestinations = db.accounts.filter(
      (a: DbAccount) => a.accountScope === 'transfer_destination' && a.status === 'open'
    );
    const updatedTransactions = db.transactions.filter((t: DbTransaction) => t.userId === fromAcc.userId);

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      success: true,
      status: txStatus,
      message:
        txStatus === 'pending'
          ? `Transfer of $${numAmount.toFixed(2)} submitted and pending settlement.`
          : `Successfully transferred $${numAmount.toFixed(2)}`,
      reference: refCode,
      updatedSourceBalance: fromAcc.balance,
      updatedAvailableBalance: fromAcc.availableBalance ?? fromAcc.balance,
      transaction: debitTx,
      accounts: updatedAccounts,
      transferDestinations: updatedDestinations,
      transactions: updatedTransactions
    });
  });

  // 7. Bill Pay
  app.post('/api/billpay', (req: Request, res: Response) => {
    const { fromAccountId, payeeName, amount, scheduledDate, accountNumber } = req.body;
    const numAmount = parseFloat(amount);

    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Please enter a valid payment amount.' });
    }

    const db = getDB();
    const fromAcc = db.accounts.find((a: DbAccount) => a.id === fromAccountId);
    if (!fromAcc) {
      return res.status(404).json({ error: 'Source account not found.' });
    }

    if (fromAcc.status === 'pending_approval' || fromAcc.status === 'blocked' || fromAcc.locked || fromAcc.status === 'locked' || fromAcc.status === 'closed') {
      return res.status(403).json({ error: `${fromAcc.name} is currently ${fromAcc.status.replace('_', ' ')} and cannot pay bills.` });
    }
    if (fromAcc.transferBlocked) {
      return res.status(403).json({ error: `Outgoing payments/transfers are blocked on ${fromAcc.name}.` });
    }

    const currentAvail = fromAcc.availableBalance ?? fromAcc.balance;
    if (fromAcc.type !== 'credit' && currentAvail < numAmount) {
      return res.status(400).json({ error: `Insufficient funds in ${fromAcc.name} (Available: $${currentAvail.toFixed(2)}).` });
    }

    if (fromAcc.type === 'credit') {
      fromAcc.balance = Math.round((fromAcc.balance + numAmount) * 100) / 100;
    } else {
      fromAcc.balance = Math.round((fromAcc.balance - numAmount) * 100) / 100;
      fromAcc.availableBalance = Math.round((currentAvail - numAmount) * 100) / 100;
    }

    const dateStr = scheduledDate || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const refCode = `BP-${Math.floor(1000000 + Math.random() * 9000000)}`;

    const billTx: DbTransaction = {
      id: `tx_${Date.now()}`,
      userId: fromAcc.userId,
      accountId: fromAcc.id,
      date: dateStr,
      rawDate: new Date().toISOString(),
      description: `Bill Pay: ${payeeName}`,
      category: 'Bill Payment',
      amount: -numAmount,
      type: 'debit',
      status: 'completed',
      merchant: payeeName,
      reference: refCode
    };

    db.transactions.unshift(billTx);
    db.auditLogs.unshift({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: `Danny Vance`,
      action: 'SIMULATED_BILL_PAYMENT',
      details: `Paid $${numAmount.toFixed(2)} to ${payeeName} (Acct: ${accountNumber || 'N/A'}). Ref: ${refCode}`,
      ip: '127.0.0.1'
    });

    saveDB(db);

    const updatedAccounts = db.accounts.filter(
      (a: DbAccount) => a.userId === fromAcc.userId && a.accountScope !== 'transfer_destination'
    );
    const updatedTransactions = db.transactions.filter((t: DbTransaction) => t.userId === fromAcc.userId);

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      success: true,
      message: `Bill payment of $${numAmount.toFixed(2)} to ${payeeName} processed successfully.`,
      reference: refCode,
      transaction: billTx,
      accounts: updatedAccounts,
      transactions: updatedTransactions
    });
  });

  // 8. Mobile Check Deposit
  app.post('/api/deposit', (req: Request, res: Response) => {
    const { toAccountId, amount, checkNumber } = req.body;
    const numAmount = parseFloat(amount);

    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Please enter a valid deposit amount.' });
    }

    const db = getDB();
    const toAcc = db.accounts.find((a: DbAccount) => a.id === toAccountId) || db.accounts[0];
    if (!toAcc) {
      return res.status(404).json({ error: 'Destination account not found.' });
    }
    if (toAcc.status === 'pending_approval' || toAcc.status === 'blocked' || toAcc.locked || toAcc.status === 'locked' || toAcc.status === 'closed') {
      return res.status(403).json({ error: `${toAcc.name} is currently ${toAcc.status.replace('_', ' ')} and cannot accept deposits.` });
    }

    const baseAvail = toAcc.availableBalance ?? toAcc.balance;
    toAcc.balance = Math.round((toAcc.balance + numAmount) * 100) / 100;
    toAcc.availableBalance = Math.round((baseAvail + numAmount) * 100) / 100;

    const refCode = `DEP-${Math.floor(100000 + Math.random() * 900000)}`;
    const depositTx: DbTransaction = {
      id: `tx_${Date.now()}`,
      userId: toAcc.userId,
      accountId: toAcc.id,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      rawDate: new Date().toISOString(),
      description: `Mobile Deposit Check #${checkNumber || '8921'}`,
      category: 'Deposit',
      amount: numAmount,
      type: 'credit',
      status: 'completed',
      merchant: 'USAA Mobile Check Capture',
      reference: refCode
    };

    db.transactions.unshift(depositTx);
    db.auditLogs.unshift({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: `Danny Vance`,
      action: 'MOBILE_CHECK_DEPOSIT',
      details: `Simulated check deposit for $${numAmount.toFixed(2)} into ${toAcc.name}. Ref: ${refCode}`,
      ip: '127.0.0.1'
    });

    saveDB(db);

    const updatedAccounts = db.accounts.filter(
      (a: DbAccount) => a.userId === toAcc.userId && a.accountScope !== 'transfer_destination'
    );
    const updatedTransactions = db.transactions.filter((t: DbTransaction) => t.userId === toAcc.userId);

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      success: true,
      message: `Deposit of $${numAmount.toFixed(2)} successfully credited to ${toAcc.name}!`,
      reference: refCode,
      newBalance: toAcc.balance,
      transaction: depositTx,
      accounts: updatedAccounts,
      transactions: updatedTransactions
    });
  });

  // 9. Card Controls (Lock/Unlock)
  app.post('/api/cards/toggle-lock', (req: Request, res: Response) => {
    const { cardId } = req.body;
    const db = getDB();
    const card = db.accounts.find((a: DbAccount) => a.id === cardId);
    if (!card) return res.status(404).json({ error: 'Card not found' });

    card.locked = !card.locked;
    db.auditLogs.unshift({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: 'Danny Vance',
      action: card.locked ? 'CARD_LOCKED' : 'CARD_UNLOCKED',
      details: `Security status for ${card.name} updated to ${card.locked ? 'LOCKED' : 'ACTIVE'}.`,
      ip: '127.0.0.1'
    });

    saveDB(db);
    res.json({ success: true, locked: card.locked, message: card.locked ? 'Card has been locked. New charges will be declined.' : 'Card is now unlocked and active.' });
  });

  // 10. Live Chat / Support Messages
  app.get('/api/support/messages', (_req: Request, res: Response) => {
    const db = getDB();
    res.json({ messages: db.messages });
  });

  app.post('/api/support/messages', (req: Request, res: Response) => {
    const { text, isAgent, senderName, senderRole } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ error: 'Text required' });

    // Explicitly verify whether message comes from an admin/agent
    const isAdminOrAgent = Boolean(
      isAgent ||
      senderRole === 'admin' ||
      senderName?.toLowerCase().includes('admin') ||
      senderName?.toLowerCase().includes('supervisor') ||
      senderName?.toLowerCase().includes('representative') ||
      senderName?.toLowerCase().includes('assistant') ||
      senderName?.toLowerCase().includes('usaa')
    );

    const db = getDB();
    const newMsg: DbMessage = {
      id: `msg_${Date.now()}`,
      sender: isAdminOrAgent ? 'agent' : 'user',
      senderName: senderName || (isAdminOrAgent ? 'USAA Representative' : 'Danny Vance'),
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      isAgent: isAdminOrAgent
    };
    db.messages.push(newMsg);

    // CRITICAL: The USAA Virtual Assistant should ONLY reply when the customer writes.
    // It must NEVER trigger or reply when an administrator, supervisor, or bank agent writes or replies.
    if (!isAdminOrAgent) {
      setTimeout(() => {
        const replyDb = getDB();
        let autoReply = "Thank you for contacting USAA Member Services. A support representative will be with you shortly. For immediate assistance with card security, transfers, or simulated deposits, please use the quick actions panel.";
        const lower = text.toLowerCase();
        
        if (
          lower.includes('emergency') ||
          lower.includes('urgent') ||
          lower.includes('fraud') ||
          lower.includes('hacked') ||
          lower.includes('stolen card') ||
          lower.includes('unauthorized')
        ) {
          autoReply = "🚨 USAA Emergency Support Alert: We have flagged this as an urgent customer request. If your card is lost, stolen, or compromised, please lock your card immediately in the 'Manage Cards' section. An emergency fraud specialist has been notified.";
        } else if (lower.includes('routing') || lower.includes('routing number')) {
          autoReply = "USAA Federal Savings Bank routing transit number for direct deposits and wire transfers is 314074269.";
        } else if (lower.includes('balance') || lower.includes('checking')) {
          autoReply = "Your current USAA Checking balance is $2,843.27 and USAA Savings balance is $6,420.15.";
        } else if (lower.includes('lock') || lower.includes('lost') || lower.includes('stolen')) {
          autoReply = "If your card is misplaced or stolen, you can instantly lock your USAA Visa Signature® Card from the 'Credit Cards' tab or 'Manage Cards' menu to prevent unauthorized transactions.";
        } else if (lower.includes('admin') || lower.includes('representative') || lower.includes('human')) {
          autoReply = "I have queued this conversation for our USAA Admin Supervisor. They can review and reply directly via the Admin Portal at /admin.";
        }

        replyDb.messages.push({
          id: `msg_${Date.now() + 1}`,
          sender: 'agent',
          senderName: 'USAA Virtual Assistant',
          text: autoReply,
          timestamp: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
          isAgent: true
        });
        saveDB(replyDb);
      }, 500);
    }

    saveDB(db);
    res.json({ success: true, message: newMsg });
  });

  // 11. Admin overview and management
  app.get('/api/admin/overview', (_req: Request, res: Response) => {
    const db = getDB();
    const totalDeposited = db.accounts
      .filter((a: DbAccount) => (a.type === 'checking' || a.type === 'savings') && a.accountScope !== 'transfer_destination')
      .reduce((sum: number, a: DbAccount) => sum + (a.balance || 0), 0);
    const totalLoans = db.accounts
      .filter((a: DbAccount) => a.type === 'loan' || a.type === 'credit')
      .reduce((sum: number, a: DbAccount) => sum + (a.balance || 0), 0);

    res.json({
      totalUsers: db.users.length,
      activeUsers: db.users.filter((u: DbUser) => u.status === 'active').length,
      pendingUsersCount: db.users.filter((u: DbUser) => u.status === 'pending_approval').length,
      pendingAccountsCount: db.accounts.filter((a: DbAccount) => a.status === 'pending_approval').length,
      blockedAccountsCount: db.accounts.filter((a: DbAccount) => a.status === 'blocked' || a.transferBlocked).length,
      destinationAccountsCount: db.accounts.filter((a: DbAccount) => a.accountScope === 'transfer_destination').length,
      pendingTransactionsCount: db.transactions.filter((t: DbTransaction) => t.status === 'pending').length,
      totalAccounts: db.accounts.length,
      totalSimulatedDeposits: totalDeposited,
      totalSimulatedLoans: totalLoans,
      recentTransactionsCount: db.transactions.length,
      pendingTickets: db.messages.filter((m: DbMessage) => !m.isAgent).length,
      auditLogsCount: db.auditLogs.length,
      systemHealth: '100% Operational (Sandbox Isolated)'
    });
  });

  app.get('/api/admin/users', (_req: Request, res: Response) => {
    const db = getDB();
    res.json({ users: db.users });
  });

  app.post('/api/admin/users/:id/status', (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body || {};
    const allowedStatuses = new Set(['active', 'pending_approval', 'suspended']);
    if (!allowedStatuses.has(status)) {
      return res.status(400).json({ error: 'Invalid user status.' });
    }
    const db = getDB();
    const user = db.users.find((u: DbUser) => u.id === id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const prevStatus = user.status;
    user.status = status;

    let activatedAccounts = 0;
    if (status === 'active') {
      db.accounts.forEach((acc: DbAccount) => {
        if (acc.userId === user.id && acc.status === 'pending_approval') {
          acc.status = 'open';
          acc.locked = false;
          acc.balanceLabel = acc.type === 'loan' || acc.type === 'credit' ? 'Current balance' : 'Available balance';
          activatedAccounts += 1;
        }
      });
      // Complete any pending welcome credit transactions belonging to this newly activated customer
      db.transactions.forEach((t: DbTransaction) => {
        if (t.userId === user.id && t.reference?.startsWith('DEP-INIT-') && t.status === 'pending') {
          t.status = 'completed';
        }
      });
    }

    db.notifications.unshift({
      id: `notif_${Date.now()}`,
      userId: user.id,
      title: status === 'active' ? 'Account Approved & Active' : `Account Status: ${status.toUpperCase()}`,
      message:
        status === 'active'
          ? `Your USAA member profile${activatedAccounts > 0 ? ` and ${activatedAccounts} account(s)` : ''} have been approved and activated.`
          : `An administrator updated your profile status to ${status.replace('_', ' ')}.`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      read: false,
      type: status === 'active' ? 'success' : 'warning'
    });

    db.auditLogs.unshift({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: 'Admin Supervisor',
      action: prevStatus === 'pending_approval' && status === 'active' ? 'ADMIN_APPROVE_NEW_USER' : 'USER_STATUS_CHANGE',
      details: `Updated user ${user.name} from ${prevStatus} to ${status.toUpperCase()}${activatedAccounts > 0 ? ` and activated ${activatedAccounts} pending account(s)` : ''}.`,
      ip: '10.0.4.12'
    });
    saveDB(db);
    res.json({ success: true, user, activatedAccounts });
  });

  // Admin: Account status & transfer controls (approve, block/unblock account, block/allow transfers)
  app.post('/api/admin/accounts/:id/controls', (req: Request, res: Response) => {
    const { id } = req.params;
    const { action, reason } = req.body || {};
    const db = getDB();
    const account = db.accounts.find((a: DbAccount) => a.id === id);
    if (!account) return res.status(404).json({ error: 'Account not found.' });

    let auditAction = 'ADMIN_ACCOUNT_CONTROL';
    let detailMsg = '';
    let notifTitle = 'Account Security Update';
    let notifMsg = '';
    let notifType = 'info';

    switch (action) {
      case 'approve':
        account.status = 'open';
        account.locked = false;
        account.balanceLabel = account.type === 'loan' || account.type === 'credit' ? 'Current balance' : 'Available balance';
        // Also ensure customer profile is active if it was pending approval
        {
          const owner = db.users.find((u: DbUser) => u.id === account.userId);
          if (owner && owner.status === 'pending_approval') {
            owner.status = 'active';
          }
        }
        auditAction = 'ADMIN_APPROVE_ACCOUNT';
        detailMsg = `Approved new account ${account.name} (${account.accountNumber}) — now active.`;
        notifTitle = 'New Account Approved';
        notifMsg = `Your ${account.name} (${account.accountNumber}) has been approved by an administrator and is now active.`;
        notifType = 'success';
        break;
      case 'block_account':
        account.status = 'blocked';
        account.locked = true;
        auditAction = 'ADMIN_BLOCK_ACCOUNT';
        detailMsg = `Blocked account ${account.name} (${account.accountNumber}). Reason: ${reason || 'Admin security restriction'}`;
        notifTitle = 'Account Temporarily Blocked';
        notifMsg = `${account.name} (${account.accountNumber}) has been placed on a security block by an administrator.`;
        notifType = 'warning';
        break;
      case 'unblock_account':
        account.status = 'open';
        account.locked = false;
        auditAction = 'ADMIN_UNBLOCK_ACCOUNT';
        detailMsg = `Unblocked account ${account.name} (${account.accountNumber}) — restored to active.`;
        notifTitle = 'Account Restored';
        notifMsg = `The block on ${account.name} (${account.accountNumber}) has been lifted.`;
        notifType = 'success';
        break;
      case 'block_transfers':
        account.transferBlocked = true;
        auditAction = 'ADMIN_BLOCK_TRANSFERS';
        detailMsg = `Blocked outgoing transfers on ${account.name} (${account.accountNumber}). Reason: ${reason || 'Admin transfer hold'}`;
        notifTitle = 'Outgoing Transfers Restricted';
        notifMsg = `Outgoing transfers on ${account.name} (${account.accountNumber}) have been blocked by an administrator.`;
        notifType = 'warning';
        break;
      case 'allow_transfers':
        account.transferBlocked = false;
        auditAction = 'ADMIN_ALLOW_TRANSFERS';
        detailMsg = `Re-enabled outgoing transfers on ${account.name} (${account.accountNumber}).`;
        notifTitle = 'Transfers Enabled';
        notifMsg = `Outgoing transfers are now enabled on ${account.name} (${account.accountNumber}).`;
        notifType = 'success';
        break;
      default:
        return res.status(400).json({ error: 'Unsupported account control action.' });
    }

    db.notifications.unshift({
      id: `notif_${Date.now()}`,
      userId: account.userId,
      title: notifTitle,
      message: notifMsg,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      read: false,
      type: notifType
    });

    db.auditLogs.unshift({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: 'Admin Supervisor',
      action: auditAction,
      details: detailMsg,
      ip: '10.0.4.12'
    });

    saveDB(db);
    res.json({ success: true, account });
  });

  // Admin: Credit funds to or remove (debit) funds from a customer account with ledger transaction
  app.post('/api/admin/accounts/:id/funds', (req: Request, res: Response) => {
    const { id } = req.params;
    const { operation, amount, description, reason } = req.body || {};
    const numAmount = Math.round((parseFloat(amount) || 0) * 100) / 100;

    if (operation !== 'credit' && operation !== 'debit') {
      return res.status(400).json({ error: 'Operation must be "credit" or "debit".' });
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than $0.00.' });
    }

    const db = getDB();
    const account = db.accounts.find((a: DbAccount) => a.id === id);
    if (!account) return res.status(404).json({ error: 'Account not found.' });

    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const refCode = `ADM-${operation === 'credit' ? 'CRD' : 'DEB'}-${Math.floor(100000 + Math.random() * 900000)}`;
    const memoText = String(description || reason || '').trim();

    if (operation === 'credit') {
      if (account.type === 'loan' || account.type === 'credit') {
        account.balance = Math.max(0, Math.round((account.balance - numAmount) * 100) / 100);
      } else {
        const baseAvail = account.availableBalance ?? account.balance;
        account.balance = Math.round((account.balance + numAmount) * 100) / 100;
        account.availableBalance = Math.round((baseAvail + numAmount) * 100) / 100;
      }
    } else {
      if (account.type !== 'credit' && account.type !== 'loan') {
        const currentAvail = account.availableBalance ?? account.balance;
        if (currentAvail < numAmount) {
          return res.status(400).json({
            error: `Cannot remove $${numAmount.toFixed(2)} — ${account.name} only has $${currentAvail.toFixed(2)} available.`
          });
        }
        account.balance = Math.round((account.balance - numAmount) * 100) / 100;
        account.availableBalance = Math.round((currentAvail - numAmount) * 100) / 100;
      } else {
        account.balance = Math.round((account.balance + numAmount) * 100) / 100;
      }
    }

    const adminTx: DbTransaction = {
      id: `tx_${Date.now()}_${operation}`,
      userId: account.userId,
      accountId: account.id,
      date: dateStr,
      rawDate: now.toISOString(),
      description: memoText || (operation === 'credit' ? 'Administrative Funds Credit' : 'Administrative Funds Removal'),
      category: operation === 'credit' ? 'Deposit' : 'Adjustment',
      amount: operation === 'credit' ? numAmount : -numAmount,
      type: operation,
      status: 'completed',
      merchant: 'USAA Administrative Adjustment',
      reference: refCode
    };
    db.transactions.unshift(adminTx);

    db.notifications.unshift({
      id: `notif_${Date.now()}`,
      userId: account.userId,
      title: operation === 'credit' ? 'Funds Credited to Account' : 'Funds Removed from Account',
      message: `$${numAmount.toFixed(2)} was ${operation === 'credit' ? 'credited to' : 'removed from'} ${account.name} (${account.accountNumber}). Ref: ${refCode}`,
      date: dateStr,
      read: false,
      type: operation === 'credit' ? 'success' : 'info'
    });

    db.auditLogs.unshift({
      id: `log_${Date.now()}`,
      timestamp: now.toISOString(),
      actor: 'Admin Supervisor',
      action: operation === 'credit' ? 'ADMIN_CREDIT_FUNDS' : 'ADMIN_REMOVE_FUNDS',
      details: `${operation === 'credit' ? 'Credited' : 'Removed'} $${numAmount.toFixed(2)} ${operation === 'credit' ? 'to' : 'from'} ${account.name} (${account.accountNumber}). New balance: $${account.balance.toFixed(2)}. Note: ${memoText || 'N/A'}`,
      ip: '10.0.4.12'
    });

    saveDB(db);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ success: true, account, transaction: adminTx, accounts: db.accounts, transactions: db.transactions });
  });

  app.post('/api/admin/accounts/:id/adjust', (req: Request, res: Response) => {
    const { id } = req.params;
    const { amount, reason } = req.body;
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount)) return res.status(400).json({ error: 'Valid amount required' });

    const db = getDB();
    const account = db.accounts.find((a: DbAccount) => a.id === id);
    if (!account) return res.status(404).json({ error: 'Account not found' });

    account.balance = Math.round(numAmount * 100) / 100;
    if (account.type !== 'credit' && account.type !== 'loan') {
      const pendingDebitTotal = db.transactions
        .filter((t: DbTransaction) => t.accountId === account.id && t.status === 'pending' && t.type === 'debit' && t.amount < 0)
        .reduce((sum: number, t: DbTransaction) => sum + Math.abs(t.amount), 0);
      account.availableBalance = Math.max(0, Math.round((account.balance - pendingDebitTotal) * 100) / 100);
    } else if (account.availableBalance !== undefined) {
      account.availableBalance = account.balance;
    }

    db.auditLogs.unshift({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: 'Admin Supervisor',
      action: 'ADMIN_BALANCE_ADJUSTMENT',
      details: `Adjusted balance of ${account.name} (${account.accountNumber}) to $${numAmount.toFixed(2)}. Reason: ${reason || 'Admin simulation test'}`,
      ip: '10.0.4.12'
    });

    saveDB(db);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ success: true, account });
  });

  // Admin: Create customer account or designated transfer destination account
  app.post('/api/admin/accounts', (req: Request, res: Response) => {
    const {
      name,
      type,
      balance,
      accountNumber,
      fullAccountNumber,
      routingNumber,
      userId,
      accountScope,
      status
    } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Account name is required' });

    const numBalance = parseFloat(balance) || 0;
    const db = getDB();
    const scope: 'customer' | 'transfer_destination' =
      accountScope === 'transfer_destination' ? 'transfer_destination' : 'customer';
    const targetUserId = scope === 'transfer_destination' ? 'usr_admin' : (userId || 'usr_danny');
    const cleanDigits = String(accountNumber || Math.floor(1000 + Math.random() * 9000)).replace(/[^0-9]/g, '').slice(-4);
    const initialStatus = status === 'pending_approval' ? 'pending_approval' : 'open';

    const newAccount: DbAccount = {
      id: `acc_${Date.now()}`,
      userId: targetUserId,
      name: name.trim(),
      accountNumber: `•••• ${cleanDigits || '4421'}`,
      fullAccountNumber: fullAccountNumber || `982014${cleanDigits || '4421'}`,
      routingNumber: routingNumber || '314074269',
      type: type || 'checking',
      balance: Math.round(numBalance * 100) / 100,
      availableBalance: Math.round(numBalance * 100) / 100,
      balanceLabel:
        initialStatus === 'pending_approval'
          ? 'Pending approval'
          : type === 'loan' || type === 'credit'
          ? 'Current balance'
          : 'Available balance',
      icon: type || 'checking',
      status: initialStatus,
      accountScope: scope,
      createdBy: 'admin'
    };

    db.accounts.push(newAccount);

    db.auditLogs.unshift({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: 'Admin Supervisor',
      action: scope === 'transfer_destination' ? 'ADMIN_CREATE_DESTINATION_ACCOUNT' : 'ADMIN_CREATE_ACCOUNT',
      details: `Created ${scope === 'transfer_destination' ? 'transfer destination' : 'customer'} account: ${newAccount.name} (${newAccount.accountNumber}) [${initialStatus}] with balance $${numBalance.toFixed(2)}.`,
      ip: '10.0.4.12'
    });

    saveDB(db);
    res.json({ success: true, account: newAccount });
  });

  // Admin: Directly create/post a simulated transaction (pending, completed, or failed)
  app.post('/api/admin/transactions', (req: Request, res: Response) => {
    const { accountId, description, amount, type, status, merchant } = req.body || {};
    const numAmount = Math.round((parseFloat(amount) || 0) * 100) / 100;
    if (!accountId || isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Valid accountId and positive amount are required.' });
    }

    const db = getDB();
    const account = db.accounts.find((a: DbAccount) => a.id === accountId);
    if (!account) return res.status(404).json({ error: 'Account not found.' });

    const txType: 'credit' | 'debit' = type === 'credit' ? 'credit' : 'debit';
    const txStatus: 'pending' | 'completed' | 'failed' =
      status === 'completed' || status === 'failed' ? status : 'pending';
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const refCode = `ADM-TX-${Math.floor(100000 + Math.random() * 900000)}`;

    // Any active debit transaction (pending or completed) is immediately removed from availableBalance
    if (txType === 'debit' && (txStatus === 'completed' || txStatus === 'pending')) {
      if (account.type === 'credit') {
        if (txStatus === 'completed') {
          account.balance = Math.round((account.balance + numAmount) * 100) / 100;
        }
      } else {
        const avail = account.availableBalance ?? account.balance;
        if (avail < numAmount) {
          return res.status(400).json({ error: `Insufficient funds in ${account.name} ($${avail.toFixed(2)} available).` });
        }
        account.availableBalance = Math.round((avail - numAmount) * 100) / 100;
        if (txStatus === 'completed') {
          account.balance = Math.round((account.balance - numAmount) * 100) / 100;
        }
      }
    } else if (txType === 'credit' && txStatus === 'completed') {
      if (account.type === 'loan' || account.type === 'credit') {
        account.balance = Math.max(0, Math.round((account.balance - numAmount) * 100) / 100);
      } else {
        const avail = account.availableBalance ?? account.balance;
        account.balance = Math.round((account.balance + numAmount) * 100) / 100;
        account.availableBalance = Math.round((avail + numAmount) * 100) / 100;
      }
    }

    const newTx: DbTransaction = {
      id: `tx_${Date.now()}_adm`,
      userId: account.userId,
      accountId: account.id,
      date: dateStr,
      rawDate: now.toISOString(),
      description: String(description || (txStatus === 'pending' ? 'Pending Administrative Transaction' : 'Administrative Transaction')).trim(),
      category: 'Transfer',
      amount: txType === 'debit' ? -numAmount : numAmount,
      type: txType,
      status: txStatus,
      merchant: String(merchant || 'USAA Administrative Operations').trim(),
      reference: refCode
    };
    db.transactions.unshift(newTx);

    db.auditLogs.unshift({
      id: `log_${Date.now()}`,
      timestamp: now.toISOString(),
      actor: 'Admin Supervisor',
      action: txStatus === 'pending' ? 'ADMIN_POST_PENDING_TRANSACTION' : 'ADMIN_POST_TRANSACTION',
      details: `Posted ${txStatus.toUpperCase()} ${txType} transaction of $${numAmount.toFixed(2)} on ${account.name} (${refCode}).`,
      ip: '10.0.4.12'
    });

    saveDB(db);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ success: true, transaction: newTx, account, accounts: db.accounts, transactions: db.transactions });
  });

  app.post('/api/admin/transactions/:id/status', (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;
    const allowedTxStatuses = new Set(['completed', 'pending', 'reversed', 'failed', 'cancelled']);
    if (!allowedTxStatuses.has(status)) {
      return res.status(400).json({ error: 'Invalid transaction status.' });
    }
    const db = getDB();
    const tx = db.transactions.find((t: DbTransaction) => t.id === id);
    if (!tx) return res.status(404).json({ error: 'Transaction not found' });

    const prevStatus = tx.status;
    if (prevStatus === status) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      return res.json({ success: true, transaction: tx, accounts: db.accounts, transactions: db.transactions });
    }

    const relatedTxs = tx.reference
      ? db.transactions.filter((t: DbTransaction) => t.reference === tx.reference)
      : [tx];

    // Pre-validate available balance before applying transitions that add a new debit/credit hold
    for (const item of relatedTxs) {
      const acc = db.accounts.find((a: DbAccount) => a.id === item.accountId);
      if (!acc) continue;
      const itemPrev = item.status;
      const absAmt = Math.abs(item.amount);
      if (item.type === 'debit' && item.amount < 0 && acc.type !== 'credit') {
        const hadAvailHold = itemPrev === 'completed' || itemPrev === 'pending';
        const needsAvailHold = status === 'completed' || status === 'pending';
        if (!hadAvailHold && needsAvailHold) {
          const avail = acc.availableBalance ?? acc.balance;
          if (avail < absAmt) {
            return res.status(400).json({
              error: `Insufficient funds in ${acc.name} to approve/hold this transaction ($${avail.toFixed(2)} available).`
            });
          }
        }
      }
    }

    for (const item of relatedTxs) {
      const acc = db.accounts.find((a: DbAccount) => a.id === item.accountId);
      if (acc) {
        const itemPrev = item.status;
        const absAmt = Math.abs(item.amount);
        const wasLedgerApplied = itemPrev === 'completed';
        const willLedgerApply = status === 'completed';

        if (item.type === 'debit' && item.amount < 0) {
          if (acc.type !== 'credit') {
            const wasAvailApplied = itemPrev === 'completed' || itemPrev === 'pending';
            const willAvailApply = status === 'completed' || status === 'pending';

            const ledgerDelta = (willLedgerApply ? -absAmt : 0) - (wasLedgerApplied ? -absAmt : 0);
            const availDelta = (willAvailApply ? -absAmt : 0) - (wasAvailApplied ? -absAmt : 0);

            if (ledgerDelta !== 0) {
              acc.balance = Math.round((acc.balance + ledgerDelta) * 100) / 100;
            }
            if (availDelta !== 0) {
              const baseAvail = acc.availableBalance ?? acc.balance;
              acc.availableBalance = Math.round((baseAvail + availDelta) * 100) / 100;
            }
          } else {
            const debtDelta = (willLedgerApply ? absAmt : 0) - (wasLedgerApplied ? absAmt : 0);
            if (debtDelta !== 0) {
              acc.balance = Math.max(0, Math.round((acc.balance + debtDelta) * 100) / 100);
            }
          }
        } else if (item.type === 'credit' && item.amount > 0) {
          if (acc.type === 'loan' || acc.type === 'credit') {
            const debtDelta = (willLedgerApply ? -absAmt : 0) - (wasLedgerApplied ? -absAmt : 0);
            if (debtDelta !== 0) {
              acc.balance = Math.max(0, Math.round((acc.balance + debtDelta) * 100) / 100);
            }
          } else {
            const creditDelta = (willLedgerApply ? absAmt : 0) - (wasLedgerApplied ? absAmt : 0);
            if (creditDelta !== 0) {
              const baseAvail = acc.availableBalance ?? acc.balance;
              acc.balance = Math.max(0, Math.round((acc.balance + creditDelta) * 100) / 100);
              acc.availableBalance = Math.max(0, Math.round((baseAvail + creditDelta) * 100) / 100);
            }
          }
        }
      }
      item.status = status;
    }

    db.auditLogs.unshift({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: 'Admin Supervisor',
      action: status === 'pending' ? 'TRANSACTION_SET_PENDING' : 'TRANSACTION_OVERRIDE',
      details: `Changed transaction ${tx.reference || tx.id} from ${prevStatus.toUpperCase()} to ${status.toUpperCase()}.`,
      ip: '10.0.4.12'
    });

    saveDB(db);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ success: true, transaction: tx, accounts: db.accounts, transactions: db.transactions });
  });

  app.get('/api/admin/audit-logs', (_req: Request, res: Response) => {
    const db = getDB();
    res.json({ logs: db.auditLogs });
  });

  // Serve static assets in production or Vite in dev
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[USAA Online Banking] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
