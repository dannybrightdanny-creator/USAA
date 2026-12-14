import React, { useState, useEffect } from 'react';
import {
  X,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Printer,
  Download,
  ArrowLeft,
  Clock,
  ImageDown,
  Share2,
  FileText,
  Check,
  Copy,
  Building2,
  ChevronLeft,
  Mail,
  RefreshCw
} from 'lucide-react';
import { BankAccount, Transaction } from '../types';
import { UsaaLogo } from './UsaaLogo';

interface TransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: BankAccount[];
  transferDestinations?: BankAccount[];
  accountHolderName?: string;
  customerEmail?: string;
  initialToZelle?: boolean;
  onTransferSuccess: (result: {
    fromAccountId: string;
    toAccountId?: string;
    amount: number;
    reference: string;
    status?: ReceiptStatus;
    updatedAccounts?: BankAccount[];
    updatedDestinations?: BankAccount[];
    updatedTransactions?: Transaction[];
    newTransaction?: Transaction;
  }) => void;
}

type ReceiptStatus = 'completed' | 'pending' | 'failed';

const PRESET_BANKS = [
  'JPMorgan Chase',
  'Bank of America',
  'Citigroup (Citibank)',
  'Wells Fargo',
  'U.S. Bancorp (U.S. Bank)',
  'Capital One',
  'PNC Financial Services (PNC Bank)',
  'Truist Bank',
  'TD Bank, N.A.',
  'BMO USA',
  'Goldman Sachs',
  'Morgan Stanley',
  'The Bank of New York Mellon (BNY Mellon)',
  'State Street Corporation',
  'Charles Schwab Corporation',
  'Northern Trust',
  'Fifth Third Bank',
  'Huntington Bancshares (Huntington National Bank)',
  'Citizens Financial Group (Citizens Bank)',
  'M&T Bank',
  'KeyBank',
  'Regions Financial Corporation',
  'First Citizens BancShares (First Citizens Bank)',
  'USAA',
  'Ally Financial (Ally Bank)',
  'American Express',
  'HSBC Bank USA',
  'Santander Bank'
] as const;

interface TransferReceiptData {
  reference: string;
  amount: number;
  fromName: string;
  toName: string;
  date: string;
  timeOnly: string;
  timestamp: string;
  status: ReceiptStatus;
  statusReason?: string;
  methodLabel: string;
  fromTitle: string;
  fromMask: string;
  recipientDisplay: string;
  toTitle: string;
  toMask?: string;
  toIsUsaa: boolean;
  transferTypeLabel: string;
}

function sanitizeAscii(input: string): string {
  return input
    .replace(/[\u2022\u25CF]/g, '*')
    .replace(/\u00AE/g, '(R)')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .trim();
}

function wrapTextLines(text: string, maxChars: number): string[] {
  const clean = sanitizeAscii(text);
  if (!clean) return [''];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word.length > maxChars ? word.slice(0, maxChars) : word;
      if (word.length > maxChars) {
        let rest = word.slice(maxChars);
        while (rest.length > 0) {
          lines.push(current);
          current = rest.slice(0, maxChars);
          rest = rest.slice(maxChars);
        }
      }
    } else if ((current + ' ' + word).length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function pdfEscape(text: string): string {
  return sanitizeAscii(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function generateReceiptPdfBlob(receipt: TransferReceiptData): Blob {
  const statusUpper =
    receipt.status === 'completed'
      ? 'COMPLETED / PAID'
      : receipt.status === 'pending'
      ? 'PENDING / IN REVIEW'
      : 'FAILED / DECLINED';

  const statusRgb =
    receipt.status === 'completed'
      ? { bg: '0.925 0.992 0.961', fg: '0.086 0.502 0.239', border: '0.655 0.953 0.816' }
      : receipt.status === 'pending'
      ? { bg: '1.000 0.984 0.922', fg: '0.706 0.325 0.035', border: '0.992 0.902 0.541' }
      : { bg: '0.996 0.949 0.949', fg: '0.725 0.110 0.110', border: '0.996 0.792 0.792' };

  const cmds: string[] = [];

  // Navy header
  cmds.push('0.031 0.184 0.325 rg');
  cmds.push('0 700 612 92 re f');
  cmds.push('1 1 1 rg');
  cmds.push('BT /F2 15 Tf 44 756 Td (USAA FEDERAL SAVINGS BANK - DEMO ENVIRONMENT) Tj ET');
  cmds.push('0.80 0.87 0.94 rg');
  cmds.push('BT /F1 10 Tf 44 734 Td (OFFICIAL ELECTRONIC FUNDS TRANSFER RECEIPT) Tj ET');
  cmds.push(`BT /F1 10 Tf 420 734 Td (${pdfEscape(receipt.date)}) Tj ET`);

  // Status banner box
  cmds.push(`${statusRgb.bg} rg`);
  cmds.push(`${statusRgb.border} RG 1 w`);
  cmds.push('44 632 524 44 re B');
  cmds.push(`${statusRgb.fg} rg`);
  cmds.push(`BT /F2 13 Tf 60 656 Td (TRANSACTION STATUS: ${pdfEscape(statusUpper)}) Tj ET`);
  cmds.push(`BT /F1 9 Tf 60 641 Td (Reference #: ${pdfEscape(receipt.reference)}) Tj ET`);

  // Amount card
  cmds.push('0.973 0.980 0.988 rg 0.878 0.910 0.941 RG 1 w');
  cmds.push('44 548 524 68 re B');
  cmds.push('0.376 0.459 0.561 rg');
  cmds.push('BT /F2 9 Tf 255 596 Td (TRANSFER AMOUNT) Tj ET');
  cmds.push(`${statusRgb.fg} rg`);
  cmds.push(`BT /F2 22 Tf 245 566 Td ($${receipt.amount.toFixed(2)}) Tj ET`);

  // Detail rows
  const rows: Array<[string, string]> = [
    ['Confirmation / Ref #:', receipt.reference],
    ['Status:', statusUpper],
    ['From (Source Account):', receipt.fromName],
    ['To (Destination):', receipt.toName],
    ['Date & Timestamp:', receipt.timestamp],
    ['Method & Rail:', receipt.methodLabel]
  ];

  let y = 514;
  for (const [label, value] of rows) {
    cmds.push('0.376 0.459 0.561 rg');
    cmds.push(`BT /F1 10 Tf 44 ${y} Td (${pdfEscape(label)}) Tj ET`);
    cmds.push('0.063 0.176 0.310 rg');
    const wrappedVal = wrapTextLines(value, 54);
    wrappedVal.forEach((line, idx) => {
      cmds.push(`BT /F2 10 Tf 205 ${y - idx * 13} Td (${pdfEscape(line)}) Tj ET`);
    });
    const rowDrop = Math.max(1, wrappedVal.length) * 14 + 12;
    cmds.push(`0.878 0.910 0.941 RG 0.6 w 44 ${y - rowDrop + 10} m 568 ${y - rowDrop + 10} l S`);
    y -= rowDrop;
  }

  // Optional status note / failure reason
  if (receipt.statusReason) {
    const noteLines = wrapTextLines(receipt.statusReason, 76);
    const boxHeight = Math.max(42, noteLines.length * 14 + 26);
    const boxBottom = y - boxHeight;
    cmds.push(`${statusRgb.bg} rg ${statusRgb.border} RG 0.8 w`);
    cmds.push(`44 ${boxBottom} 524 ${boxHeight} re B`);
    cmds.push(`${statusRgb.fg} rg`);
    cmds.push(
      `BT /F2 9 Tf 56 ${y - 16} Td (${
        receipt.status === 'failed' ? 'DECLINE / FAILURE REASON:' : 'SETTLEMENT NOTE:'
      }) Tj ET`
    );
    cmds.push('0.15 0.20 0.28 rg');
    noteLines.forEach((line, idx) => {
      cmds.push(`BT /F1 9.5 Tf 56 ${y - 31 - idx * 13} Td (${pdfEscape(line)}) Tj ET`);
    });
  }

  // Footer
  cmds.push('0.878 0.910 0.941 RG 0.75 w 44 82 m 568 82 l S');
  cmds.push('0.376 0.459 0.561 rg');
  cmds.push(
    'BT /F1 8.5 Tf 44 64 Td (USAA Simulated Demo Banking Environment - No real funds or external bank accounts affected.) Tj ET'
  );
  cmds.push(
    'BT /F1 8.5 Tf 44 50 Td (Protected by USAA Zero Liability Security Protection. Retain this receipt for your records.) Tj ET'
  );

  const streamContent = cmds.join('\n');
  const encoder = new TextEncoder();
  const streamBytes = encoder.encode(streamContent);

  const parts: string[] = [];
  const offsets: number[] = [0];
  let byteLen = 0;

  const appendText = (txt: string) => {
    byteLen += encoder.encode(txt).length;
    parts.push(txt);
  };

  appendText('%PDF-1.4\n');

  offsets.push(byteLen);
  appendText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets.push(byteLen);
  appendText('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets.push(byteLen);
  appendText(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n'
  );

  offsets.push(byteLen);
  appendText(`4 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`);

  offsets.push(byteLen);
  appendText('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');

  offsets.push(byteLen);
  appendText('6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');

  const xrefOffset = byteLen;
  appendText('xref\n0 7\n0000000000 65535 f \n');
  for (let i = 1; i <= 6; i++) {
    appendText(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  appendText(`trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(parts, { type: 'application/pdf' });
}

async function generateReceiptPngBlob(receipt: TransferReceiptData): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1120;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header
  ctx.fillStyle = '#082F53';
  ctx.fillRect(0, 0, canvas.width, 150);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('USAA FEDERAL SAVINGS BANK', 48, 66);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '18px system-ui, -apple-system, sans-serif';
  ctx.fillText('Electronic Funds Transfer Receipt (Demo Environment)', 48, 102);

  // Status badge
  const statusPalette =
    receipt.status === 'completed'
      ? { bg: '#ECFDF5', border: '#6EE7B7', text: '#16803D', label: 'COMPLETED / PAID' }
      : receipt.status === 'pending'
      ? { bg: '#FFFBEB', border: '#FCD34D', text: '#B45309', label: 'PENDING / PROCESSING' }
      : { bg: '#FEF2F2', border: '#FCA5A5', text: '#B91C1C', label: 'FAILED / DECLINED' };

  ctx.fillStyle = statusPalette.bg;
  ctx.strokeStyle = statusPalette.border;
  ctx.lineWidth = 2;
  ctx.fillRect(48, 184, 804, 84);
  ctx.strokeRect(48, 184, 804, 84);

  ctx.fillStyle = statusPalette.text;
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(`STATUS: ${statusPalette.label}`, 74, 224);
  ctx.font = '17px monospace';
  ctx.fillText(`Ref #: ${receipt.reference}`, 74, 252);

  // Amount panel
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#E0E8F0';
  ctx.fillRect(48, 296, 804, 128);
  ctx.strokeRect(48, 296, 804, 128);

  ctx.fillStyle = '#60758F';
  ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TRANSFER AMOUNT', 450, 338);

  ctx.fillStyle = statusPalette.text;
  ctx.font = 'bold 52px system-ui, -apple-system, sans-serif';
  ctx.fillText(`$${receipt.amount.toFixed(2)}`, 450, 400);
  ctx.textAlign = 'left';

  // Rows
  const detailRows: Array<[string, string]> = [
    ['Confirmation / Ref #', receipt.reference],
    ['Transaction Status', statusPalette.label],
    ['From Account', receipt.fromName],
    ['To Destination', receipt.toName],
    ['Execution Date & Time', receipt.timestamp],
    ['Method & Rail', receipt.methodLabel]
  ];

  let ry = 480;
  for (const [label, value] of detailRows) {
    ctx.fillStyle = '#60758F';
    ctx.font = '19px system-ui, -apple-system, sans-serif';
    ctx.fillText(label, 48, ry);

    ctx.fillStyle = '#102D4F';
    ctx.font = 'bold 19px system-ui, -apple-system, sans-serif';
    const lines = wrapTextLines(value, 36);
    lines.forEach((line, i) => {
      ctx.fillText(line, 330, ry + i * 26);
    });

    const rowHeight = Math.max(1, lines.length) * 26 + 26;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(48, ry + rowHeight - 16);
    ctx.lineTo(852, ry + rowHeight - 16);
    ctx.stroke();

    ry += rowHeight;
  }

  if (receipt.statusReason) {
    const reasonLines = wrapTextLines(receipt.statusReason, 64);
    const boxH = Math.max(80, reasonLines.length * 26 + 44);
    ctx.fillStyle = statusPalette.bg;
    ctx.strokeStyle = statusPalette.border;
    ctx.fillRect(48, ry + 6, 804, boxH);
    ctx.strokeRect(48, ry + 6, 804, boxH);

    ctx.fillStyle = statusPalette.text;
    ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      receipt.status === 'failed' ? 'DECLINE / FAILURE REASON' : 'SETTLEMENT NOTE',
      68,
      ry + 36
    );

    ctx.fillStyle = '#1E293B';
    ctx.font = '18px system-ui, -apple-system, sans-serif';
    reasonLines.forEach((line, i) => {
      ctx.fillText(line, 68, ry + 66 + i * 24);
    });
  }

  // Footer
  ctx.fillStyle = '#60758F';
  ctx.font = '16px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'Simulated demo banking environment. Protected by USAA Zero Liability Security Protection.',
    450,
    1070
  );
  ctx.textAlign = 'left';

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }
      try {
        const dataUrl = canvas.toDataURL('image/png');
        const base64 = dataUrl.split(',')[1];
        const bin = atob(base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        resolve(new Blob([bytes], { type: 'image/png' }));
      } catch {
        resolve(null);
      }
    }, 'image/png', 1.0);
  });
}

function generateReceiptText(receipt: TransferReceiptData): string {
  const statusLabel =
    receipt.status === 'completed'
      ? 'Completed / Paid'
      : receipt.status === 'pending'
      ? 'Pending / Processing'
      : 'Failed / Declined';

  const lines = [
    'USAA FEDERAL SAVINGS BANK - TRANSFER RECEIPT (DEMO)',
    '==============================================================',
    `Confirmation / Ref # : ${receipt.reference}`,
    `Transaction Status   : ${statusLabel}`,
    `Amount               : $${receipt.amount.toFixed(2)}`,
    `From Account         : ${receipt.fromName}`,
    `To Destination       : ${receipt.toName}`,
    `Date & Time          : ${receipt.timestamp}`,
    `Method & Rail        : ${receipt.methodLabel}`
  ];

  if (receipt.statusReason) {
    lines.push(
      `${receipt.status === 'failed' ? 'Failure Reason' : 'Settlement Note'}      : ${receipt.statusReason}`
    );
  }

  lines.push(
    '==============================================================',
    'Simulated demo banking environment. Protected by USAA Zero Liability Security Protection.'
  );

  return lines.join('\n');
}

function deliverBlobToDevice(blob: Blob, filename: string): void {
  const nav = navigator as Navigator & { msSaveOrOpenBlob?: (b: Blob, name?: string) => boolean };
  if (typeof nav.msSaveOrOpenBlob === 'function') {
    nav.msSaveOrOpenBlob(blob, filename);
    return;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const supportsDownloadAttr = typeof link.download !== 'undefined';

  if (supportsDownloadAttr) {
    link.href = url;
    link.download = filename;
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      if (link.parentNode) {
        link.parentNode.removeChild(link);
      }
    }, 300);
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 30000);
  } else {
    // Fallback for older iOS WebViews where <a download> is unsupported
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      const a = document.createElement('a');
      a.href = dataUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        if (a.parentNode) a.parentNode.removeChild(a);
      }, 300);
      URL.revokeObjectURL(url);
    };
    reader.readAsDataURL(blob);
  }
}

export const TransferModal: React.FC<TransferModalProps> = ({
  isOpen,
  onClose,
  accounts,
  transferDestinations = [],
  accountHolderName,
  customerEmail,
  initialToZelle = false,
  onTransferSuccess
}) => {
  const [transferType, setTransferType] = useState<'internal' | 'external' | 'zelle'>(
    initialToZelle ? 'zelle' : 'internal'
  );
  const [fromAccountId, setFromAccountId] = useState(accounts[0]?.id || '');
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id || transferDestinations[0]?.id || '');
  const [recipient, setRecipient] = useState('');
  // Any external bank fields
  const [selectedBankOption, setSelectedBankOption] = useState('');
  const [externalBankName, setExternalBankName] = useState('');
  const [externalAccountNumber, setExternalAccountNumber] = useState('');
  const [externalRoutingNumber, setExternalRoutingNumber] = useState('');
  const [recipientHolderName, setRecipientHolderName] = useState('');

  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [deliverySpeed, setDeliverySpeed] = useState<'immediate' | 'standard'>('immediate');
  const [step, setStep] = useState<'input' | 'confirm' | 'verify' | 'success'>('input');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [receiptData, setReceiptData] = useState<TransferReceiptData | null>(null);

  // Email OTP verification state
  const [verificationId, setVerificationId] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);

  const allDestinationPool = [...accounts, ...transferDestinations];

  useEffect(() => {
    if (isOpen) {
      setTransferType(initialToZelle ? 'zelle' : 'internal');
      setStep('input');
      setError(null);
      setDownloadNotice(null);
      setCopiedRef(false);
      setVerificationId('');
      setVerificationCode('');
      setOtpSecondsLeft(0);
      setResendCooldown(0);
    }
  }, [isOpen, initialToZelle]);

  useEffect(() => {
    if (!isOpen || step !== 'verify') return;
    const timer = setInterval(() => {
      setOtpSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, step]);

  useEffect(() => {
    if (!isOpen) return;
    const eligibleSource = accounts.filter((a) => a.type !== 'loan');
    const validFrom = eligibleSource.some((a) => a.id === fromAccountId);
    const activeFromId = validFrom
      ? fromAccountId
      : (eligibleSource.find((a) => a.status === 'open' && !a.transferBlocked && !a.locked) || eligibleSource[0])?.id || '';

    if (activeFromId !== fromAccountId) {
      setFromAccountId(activeFromId);
    }

    const combinedDestinations = [...accounts, ...transferDestinations].filter(
      (a) => a.id !== activeFromId && a.status === 'open'
    );
    const validTo = combinedDestinations.some((a) => a.id === toAccountId);
    if (!validTo) {
      setToAccountId(combinedDestinations[0]?.id || '');
    }
  }, [accounts, transferDestinations, isOpen]);

  if (!isOpen) return null;

  const fromAccount = accounts.find(a => a.id === fromAccountId) || accounts[0];
  const toAccount = allDestinationPool.find(a => a.id === toAccountId);
  const numAmount = parseFloat(amount);
  const fromAvailable = fromAccount ? (fromAccount.availableBalance ?? fromAccount.balance) : 0;
  const exceedsBalance = Boolean(
    fromAccount && fromAccount.type !== 'credit' && !isNaN(numAmount) && numAmount > fromAvailable
  );
  const fromRestrictionReason = !fromAccount
    ? null
    : fromAccount.status === 'pending_approval'
    ? `${fromAccount.name} is pending administrator approval before it can send transfers.`
    : fromAccount.status === 'blocked' || fromAccount.locked || fromAccount.status === 'locked' || fromAccount.status === 'closed'
    ? `${fromAccount.name} is currently ${fromAccount.status === 'blocked' ? 'blocked' : fromAccount.locked ? 'locked' : fromAccount.status}. Outgoing transfers are disabled.`
    : fromAccount.transferBlocked
    ? `Outgoing transfers are currently blocked on ${fromAccount.name}. Please contact an administrator.`
    : null;

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fromAccount) {
      setError('No eligible source account is available for transfer.');
      return;
    }

    if (fromRestrictionReason) {
      setError(fromRestrictionReason);
      return;
    }

    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid transfer amount greater than $0.00');
      return;
    }

    if (transferType === 'zelle' && !recipient.trim()) {
      setError('Please provide recipient email or phone number for Zelle® transfer.');
      return;
    }

    if (transferType === 'external') {
      if (!externalBankName.trim()) {
        setError('Please enter the destination bank name.');
        return;
      }
      if (!externalAccountNumber.trim()) {
        setError('Please enter the destination account number.');
        return;
      }
      if (!recipientHolderName.trim()) {
        setError('Please enter the recipient account holder name.');
        return;
      }
    }

    if (transferType === 'internal') {
      if (!toAccount) {
        setError('Please select a destination account.');
        return;
      }
      if (fromAccountId === toAccountId) {
        setError('Source and destination accounts must be different.');
        return;
      }
    }

    setStep('confirm');
  };

  const getDestinationDisplayName = () => {
    if (transferType === 'zelle') {
      return `Zelle® (${recipient})`;
    }
    if (transferType === 'external') {
      return `${externalBankName} (•••• ${externalAccountNumber.slice(-4)}) - ${recipientHolderName}`;
    }
    return toAccount ? `${toAccount.name} (${toAccount.accountNumber})` : 'Destination Account';
  };

  const handleRequestVerificationCode = async () => {
    if (!fromAccount) {
      setError('No eligible source account is available for transfer.');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const isExt = transferType === 'external' || transferType === 'zelle';
      const response = await fetch('/api/transfers/request-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromAccountId: fromAccount.id,
          toAccountId: transferType === 'internal' ? toAccount?.id : undefined,
          amount: numAmount,
          isExternal: isExt,
          recipientName: transferType === 'zelle' ? recipient : recipientHolderName,
          externalBankName: transferType === 'external' ? externalBankName : undefined,
          externalAccountNumber: transferType === 'external' ? externalAccountNumber : undefined,
          deliverySpeed
        })
      });

      let data: any = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }
      if (!response.ok || !data.verificationId) {
        setError(data.error || 'Could not send verification code to your email. Please try again.');
        return;
      }

      setVerificationId(data.verificationId);
      setVerifiedEmail(data.maskedEmail || data.email || customerEmail || 'your email');
      setVerificationCode('');
      setOtpSecondsLeft(Number(data.expiresInSeconds) || 600);
      setResendCooldown(15);
      setStep('verify');
    } catch {
      setError('Network error while sending email verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteTransfer = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!fromAccount) {
      setError('No eligible source account is available for transfer.');
      return;
    }
    const cleanCode = verificationCode.replace(/\D/g, '').trim();
    if (cleanCode.length !== 6) {
      setError('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setLoading(true);
    setError(null);
    setDownloadNotice(null);

    const now = new Date();
    const shortDate = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const timeOnly = now.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short'
    });
    const fullTimestamp = now.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
    const destinationDisplayName = getDestinationDisplayName();
    const methodLabel =
      deliverySpeed === 'standard'
        ? 'Simulated Standard ACH (1–3 Business Days)'
        : transferType === 'zelle'
        ? 'Simulated Zelle® Instant'
        : 'Simulated ACH / Immediate';

    const formatMask = (acctNum?: string) => {
      const cleaned = (acctNum || '').replace(/[^0-9A-Za-z]/g, '');
      const last4 = cleaned.slice(-4) || '0000';
      return `•••• ${last4}`;
    };

    const fromTitle = fromAccount.name;
    const fromMask = formatMask(fromAccount.accountNumber);

    const recipientDisplay =
      transferType === 'external'
        ? recipientHolderName.trim() || 'External Recipient'
        : transferType === 'zelle'
        ? recipient.trim() || 'Zelle® Recipient'
        : accountHolderName?.trim() || 'USAA Member';

    const toTitle =
      transferType === 'external'
        ? externalBankName.trim() || 'External Bank'
        : transferType === 'zelle'
        ? 'Zelle® Instant Network'
        : toAccount?.name || 'USAA Account';

    const toMask =
      transferType === 'external'
        ? formatMask(externalAccountNumber)
        : transferType === 'zelle'
        ? recipient.trim()
        : formatMask(toAccount?.accountNumber);

    const toIsUsaa =
      transferType === 'internal' ||
      (transferType === 'external' && externalBankName.trim().toUpperCase().includes('USAA'));

    const transferTypeLabel =
      transferType === 'zelle'
        ? 'Zelle® Instant Transfer'
        : deliverySpeed === 'standard'
        ? 'Standard ACH Transfer'
        : transferType === 'external'
        ? 'External Bank Transfer'
        : 'Immediate Transfer';

    try {
      const isExt = transferType === 'external' || transferType === 'zelle';
      const response = await fetch('/api/transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromAccountId: fromAccount.id,
          toAccountId: transferType === 'internal' ? toAccount?.id : undefined,
          amount: numAmount,
          memo: memo || (transferType === 'external' ? `Transfer to ${externalBankName}` : 'Online Transfer'),
          isExternal: isExt,
          recipientName: transferType === 'zelle' ? recipient : recipientHolderName,
          externalBankName: transferType === 'external' ? externalBankName : undefined,
          externalAccountNumber: transferType === 'external' ? externalAccountNumber : undefined,
          externalRoutingNumber: transferType === 'external' ? externalRoutingNumber : undefined,
          deliverySpeed,
          scheduledDate: shortDate,
          verificationId,
          verificationCode: cleanCode
        })
      });

      let data: any = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        // If OTP verification failed or expired, keep user on verification step so they can fix/resend the code
        if (data.codeError) {
          setError(data.error || 'Invalid verification code. Please try again.');
          if (data.maxAttemptsReached || data.expired) {
            setVerificationCode('');
          }
          return;
        }

        const failReference = data.reference || `TRF-FAIL-${Date.now().toString().slice(-6)}`;
        // Refresh ledger so the recorded failed transfer appears in payment & transaction history
        onTransferSuccess({
          fromAccountId: fromAccount.id,
          toAccountId: transferType === 'internal' ? toAccount?.id : undefined,
          amount: numAmount,
          reference: failReference,
          status: 'failed',
          updatedAccounts: Array.isArray(data.accounts) ? data.accounts : undefined,
          updatedTransactions: Array.isArray(data.transactions) ? data.transactions : undefined,
          newTransaction: data.transaction
        });

        // Generate an official downloadable Failed Transaction Receipt
        setReceiptData({
          reference: failReference,
          amount: numAmount,
          fromName: `${fromAccount.name} (${fromAccount.accountNumber})`,
          toName: destinationDisplayName,
          date: shortDate,
          timeOnly,
          timestamp: fullTimestamp,
          status: 'failed',
          statusReason: data.error || 'The transfer could not be completed and was declined.',
          methodLabel,
          fromTitle,
          fromMask,
          recipientDisplay,
          toTitle,
          toMask,
          toIsUsaa,
          transferTypeLabel
        });
        setStep('success');
        return;
      }

      const finalStatus: ReceiptStatus = data.status === 'pending' ? 'pending' : 'completed';
      const finalRef = data.reference || `TRF-DEMO-${Date.now().toString().slice(-6)}`;

      setReceiptData({
        reference: finalRef,
        amount: numAmount,
        fromName: `${fromAccount.name} (${fromAccount.accountNumber})`,
        toName: destinationDisplayName,
        date: shortDate,
        timeOnly,
        timestamp: fullTimestamp,
        status: finalStatus,
        statusReason:
          finalStatus === 'pending'
            ? 'Your transfer has been accepted and is pending standard clearing (1–3 business days).'
            : undefined,
        methodLabel,
        fromTitle,
        fromMask,
        recipientDisplay,
        toTitle,
        toMask,
        toIsUsaa,
        transferTypeLabel
      });

      onTransferSuccess({
        fromAccountId: fromAccount.id,
        toAccountId: transferType === 'internal' ? toAccount?.id : undefined,
        amount: numAmount,
        reference: finalRef,
        status: finalStatus,
        updatedAccounts: Array.isArray(data.accounts) ? data.accounts : undefined,
        updatedDestinations: Array.isArray(data.transferDestinations) ? data.transferDestinations : undefined,
        updatedTransactions: Array.isArray(data.transactions) ? data.transactions : undefined,
        newTransaction: data.transaction
      });

      setStep('success');
    } catch (err: any) {
      // Network or unexpected failure also generates a downloadable Failed Transaction Receipt
      setReceiptData({
        reference: `TRF-FAIL-${Date.now().toString().slice(-6)}`,
        amount: numAmount,
        fromName: `${fromAccount.name} (${fromAccount.accountNumber})`,
        toName: destinationDisplayName,
        date: shortDate,
        timeOnly,
        timestamp: fullTimestamp,
        status: 'failed',
        statusReason: err?.message || 'Connection or processing error prevented transfer completion.',
        methodLabel,
        fromTitle,
        fromMask,
        recipientDisplay,
        toTitle,
        toMask,
        toIsUsaa,
        transferTypeLabel
      });
      setStep('success');
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    setStep('input');
    setAmount('');
    setMemo('');
    setRecipient('');
    setSelectedBankOption('');
    setExternalBankName('');
    setExternalAccountNumber('');
    setExternalRoutingNumber('');
    setRecipientHolderName('');
    setDeliverySpeed('immediate');
    setError(null);
    setDownloadNotice(null);
    setCopiedRef(false);
    setVerificationId('');
    setVerificationCode('');
    setOtpSecondsLeft(0);
    setResendCooldown(0);
    setReceiptData(null);
    onClose();
  };

  const showDownloadNotice = (msg: string) => {
    setDownloadNotice(msg);
    setTimeout(() => {
      setDownloadNotice((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const handleCopyReference = async () => {
    if (!receiptData) return;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(receiptData.reference);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = receiptData.reference;
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Clipboard blocked silently
    }
  };

  const handleDownloadPdfReceipt = () => {
    if (!receiptData) return;
    const pdfBlob = generateReceiptPdfBlob(receiptData);
    const filename = `USAA-Transfer-Receipt-${receiptData.status.toUpperCase()}-${receiptData.reference}.pdf`;
    deliverBlobToDevice(pdfBlob, filename);
    showDownloadNotice(`PDF receipt saved (${filename})`);
  };

  const handleDownloadPngReceipt = async () => {
    if (!receiptData) return;
    const pngBlob = await generateReceiptPngBlob(receiptData);
    if (!pngBlob) {
      handleDownloadConfirmation();
      return;
    }
    const filename = `USAA-Transfer-Receipt-${receiptData.status.toUpperCase()}-${receiptData.reference}.png`;
    deliverBlobToDevice(pngBlob, filename);
    showDownloadNotice(`Image receipt saved (${filename})`);
  };

  const handleDownloadConfirmation = () => {
    if (!receiptData) return;
    const text = generateReceiptText(receiptData);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const filename = `USAA-Transfer-Confirmation-${receiptData.status.toUpperCase()}-${receiptData.reference}.txt`;
    deliverBlobToDevice(blob, filename);
    showDownloadNotice(`Confirmation file saved (${filename})`);
  };

  const handleShareReceipt = async () => {
    if (!receiptData || typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;
    try {
      const pdfBlob = generateReceiptPdfBlob(receiptData);
      const filename = `USAA-Transfer-Receipt-${receiptData.reference}.pdf`;
      const pdfFile = new File([pdfBlob], filename, { type: 'application/pdf' });
      const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };

      if (typeof nav.canShare === 'function' && nav.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: `USAA Transfer Receipt (${receiptData.reference})`,
          text: generateReceiptText(receiptData),
          files: [pdfFile]
        });
      } else {
        await navigator.share({
          title: `USAA Transfer Receipt (${receiptData.reference})`,
          text: generateReceiptText(receiptData)
        });
      }
    } catch {
      // User dismissed share sheet or share unavailable; ignore silently
    }
  };

  const canShareOnDevice = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[92vh] flex flex-col overflow-hidden border border-[#E0E8F0] animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="bg-[#082F53] px-6 py-3 text-white flex items-center justify-end border-b border-[#0d3b66] shrink-0">
          <button
            onClick={resetAndClose}
            aria-label="Close transfer modal"
            className="p-1 text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4-Step Flow Indicator */}
        <div className="bg-[#051F37] px-6 py-2 border-b border-white/10 flex items-center justify-center gap-3 text-[11px] text-slate-300 shrink-0">
          <div className={`flex items-center gap-1.5 ${step === 'input' ? 'text-amber-300 font-bold' : 'text-slate-400'}`}>
            <span aria-label="Step 1" className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 'input' ? 'bg-amber-400 text-slate-900 font-bold' : 'bg-slate-700 text-slate-300'}`}>1</span>
          </div>
          <span className="text-slate-600">→</span>
          <div className={`flex items-center gap-1.5 ${step === 'confirm' ? 'text-amber-300 font-bold' : 'text-slate-400'}`}>
            <span aria-label="Step 2" className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 'confirm' ? 'bg-amber-400 text-slate-900 font-bold' : 'bg-slate-700 text-slate-300'}`}>2</span>
          </div>
          <span className="text-slate-600">→</span>
          <div className={`flex items-center gap-1.5 ${step === 'verify' ? 'text-amber-300 font-bold' : 'text-slate-400'}`}>
            <span aria-label="Step 3" className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 'verify' ? 'bg-amber-400 text-slate-900 font-bold' : 'bg-slate-700 text-slate-300'}`}>3</span>
          </div>
          <span className="text-slate-600">→</span>
          <div
            className={`flex items-center gap-1.5 ${
              step === 'success'
                ? receiptData?.status === 'failed'
                  ? 'text-red-300 font-bold'
                  : receiptData?.status === 'pending'
                  ? 'text-amber-300 font-bold'
                  : 'text-emerald-300 font-bold'
                : 'text-slate-400'
            }`}
          >
            <span
              aria-label="Step 4"
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                step === 'success'
                  ? receiptData?.status === 'failed'
                    ? 'bg-red-400 text-slate-900 font-bold'
                    : receiptData?.status === 'pending'
                    ? 'bg-amber-400 text-slate-900 font-bold'
                    : 'bg-emerald-400 text-slate-900 font-bold'
                  : 'bg-slate-700 text-slate-300'
              }`}
            >
              4
            </span>
          </div>
        </div>

        {/* Content Body */}
        <div
          className={`overflow-y-auto flex-1 ${
            step === 'success' && receiptData ? 'bg-[#EDF2F7] p-0' : 'p-5 sm:p-6'
          }`}
        >
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {step === 'input' && (
            <form onSubmit={handleReview} className="space-y-3.5">
              {/* Destination Type Switcher */}
              <div className="flex rounded-lg bg-slate-100 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setTransferType('internal')}
                  className={`flex-1 py-1.5 rounded-md transition-all ${
                    transferType === 'internal' ? 'bg-white text-[#102D4F] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  USAA Account
                </button>
                <button
                  type="button"
                  onClick={() => setTransferType('external')}
                  className={`flex-1 py-1.5 rounded-md transition-all ${
                    transferType === 'external' ? 'bg-white text-[#102D4F] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Any External Bank
                </button>
                <button
                  type="button"
                  onClick={() => setTransferType('zelle')}
                  className={`flex-1 py-1.5 rounded-md transition-all ${
                    transferType === 'zelle' ? 'bg-white text-[#102D4F] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Zelle®
                </button>
              </div>

              {/* From Account */}
              <div>
                <label className="block text-xs font-semibold text-[#102D4F] mb-1">
                  From Account
                </label>
                <select
                  value={fromAccountId}
                  onChange={(e) => {
                    setFromAccountId(e.target.value);
                    setError(null);
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
                >
                  {accounts
                    .filter(a => a.type !== 'loan')
                    .map((acc) => {
                      const statusNote =
                        acc.status === 'pending_approval'
                          ? ' [Pending Approval]'
                          : acc.status === 'blocked' || acc.locked
                          ? ' [Blocked]'
                          : acc.transferBlocked
                          ? ' [Transfers Blocked]'
                          : '';
                      return (
                        <option key={acc.id} value={acc.id}>
                          {acc.name} ({acc.accountNumber}) - Available: ${(acc.availableBalance ?? acc.balance).toFixed(2)}{statusNote}
                        </option>
                      );
                    })}
                </select>
                {fromRestrictionReason && (
                  <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded px-2.5 py-1.5 mt-1.5">
                    {fromRestrictionReason}
                  </p>
                )}
              </div>

              {/* To Destination Account: Internal, Admin Destination Account, Any External Bank, or Zelle */}
              {transferType === 'internal' && (
                <div>
                  <label className="block text-xs font-semibold text-[#102D4F] mb-1">
                    To Account / Transfer Destination
                  </label>
                  <select
                    value={toAccountId}
                    onChange={(e) => setToAccountId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
                  >
                    <optgroup label="Your USAA Accounts">
                      {accounts.map((acc) => (
                        <option
                          key={acc.id}
                          value={acc.id}
                          disabled={acc.id === fromAccountId || acc.status !== 'open'}
                        >
                          {acc.name} ({acc.accountNumber})
                          {acc.id === fromAccountId
                            ? ' (Current From)'
                            : acc.status !== 'open'
                            ? ` (${acc.status.replace('_', ' ')})`
                            : ''}
                        </option>
                      ))}
                    </optgroup>
                    {transferDestinations.length > 0 && (
                      <optgroup label="Approved Destination Accounts">
                        {transferDestinations.map((dest) => (
                          <option key={dest.id} value={dest.id} disabled={dest.status !== 'open'}>
                            {dest.name} ({dest.accountNumber})
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>
              )}

              {transferType === 'external' && (
                <div className="space-y-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-xs font-bold text-[#082F53] flex items-center gap-1.5">
                    <span>Transfer to Any Bank / Financial Institution</span>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-[#102D4F]">
                      Bank Name
                    </label>
                    <select
                      value={selectedBankOption}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedBankOption(val);
                        if (val === '__custom__') {
                          if ((PRESET_BANKS as readonly string[]).includes(externalBankName)) {
                            setExternalBankName('');
                          }
                        } else {
                          setExternalBankName(val);
                        }
                      }}
                      required={selectedBankOption !== '__custom__'}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
                    >
                      <option value="">Select destination bank...</option>
                      {PRESET_BANKS.map((bank) => (
                        <option key={bank} value={bank}>
                          {bank}
                        </option>
                      ))}
                      <option value="__custom__">Other (My bank is not listed — enter manually)</option>
                    </select>

                    {selectedBankOption === '__custom__' && (
                      <input
                        type="text"
                        value={externalBankName}
                        onChange={(e) => setExternalBankName(e.target.value)}
                        placeholder="Type the bank name you are sending to"
                        required
                        autoFocus
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#102D4F] mb-1">
                        Account Number
                      </label>
                      <input
                        type="text"
                        value={externalAccountNumber}
                        onChange={(e) => setExternalAccountNumber(e.target.value)}
                        placeholder="e.g. 1029384756"
                        required
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#102D4F] mb-1">
                        Routing (ABA / Transit) #
                      </label>
                      <input
                        type="text"
                        value={externalRoutingNumber}
                        onChange={(e) => setExternalRoutingNumber(e.target.value)}
                        placeholder="e.g. 021000021"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#102D4F] mb-1">
                      Recipient / Account Holder Name
                    </label>
                    <input
                      type="text"
                      value={recipientHolderName}
                      onChange={(e) => setRecipientHolderName(e.target.value)}
                      placeholder="e.g. Sarah Jenkins or Business Name"
                      required
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
                    />
                  </div>
                </div>
              )}

              {transferType === 'zelle' && (
                <div>
                  <label className="block text-xs font-semibold text-[#102D4F] mb-1">
                    Recipient (Mobile Number or Email)
                  </label>
                  <input
                    type="text"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="e.g. friend@example.com or (210) 555-0199"
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Simulated Zelle® payment. Funds will be deducted from your demo account.
                  </p>
                </div>
              )}

              {/* Amount */}
              <div>
                <label className="block text-xs font-semibold text-[#102D4F] mb-1">
                  Transfer Amount ($)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    required
                    className="w-full pl-8 pr-4 py-2 border border-slate-300 rounded-lg text-base font-semibold focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
                  />
                </div>
                {exceedsBalance && (
                  <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mt-1.5">
                    Amount exceeds available balance (${fromAvailable.toFixed(2)}). Submitting will produce a declined transaction receipt.
                  </p>
                )}
                {/* Quick amount chips */}
                <div className="flex gap-2 mt-2">
                  {[25, 50, 100, 250].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(preset.toString())}
                      className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-medium transition-colors"
                    >
                      ${preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Settlement Timing */}
              <div>
                <label className="block text-xs font-semibold text-[#102D4F] mb-1">
                  Settlement Timing
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setDeliverySpeed('immediate')}
                    className={`py-2 px-3 rounded-lg border text-left transition-all ${
                      deliverySpeed === 'immediate'
                        ? 'border-[#1769C2] bg-blue-50/70 text-[#082F53] font-semibold'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <span className="block">Immediate</span>
                    <span className="text-[10px] font-normal text-slate-500">Completes instantly</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliverySpeed('standard')}
                    className={`py-2 px-3 rounded-lg border text-left transition-all ${
                      deliverySpeed === 'standard'
                        ? 'border-amber-500 bg-amber-50/70 text-[#082F53] font-semibold'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <span className="block">Standard ACH</span>
                    <span className="text-[10px] font-normal text-slate-500">Pending 1–3 business days</span>
                  </button>
                </div>
              </div>

              {/* Memo */}
              <div>
                <label className="block text-xs font-semibold text-[#102D4F] mb-1">
                  Memo / Note (Optional)
                </label>
                <input
                  type="text"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="e.g. Savings goal, Rent, Dinner split"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
                />
              </div>

              {/* Action Buttons */}
              <div className="sticky bottom-0 bg-white pt-3 pb-1 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#1769C2] hover:bg-[#1258a3] rounded-lg transition-colors shadow-sm flex items-center gap-1.5"
                >
                  <span>Review Transfer</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* Confirmation Step (Mandatory per requirements) */}
          {step === 'confirm' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-100 space-y-3">
                <div className="flex items-center justify-between gap-2 text-blue-900 font-bold text-sm">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#1769C2]" />
                    <span>Transfer Confirmation — Verify Details</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold uppercase">
                    Demo
                  </span>
                </div>

                <div className="text-xs space-y-2 text-slate-700">
                  <div className="flex justify-between py-1 border-b border-blue-200/50">
                    <span className="text-slate-500">From Account:</span>
                    <span className="font-semibold">{fromAccount.name} ({fromAccount.accountNumber})</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-blue-200/50">
                    <span className="text-slate-500">To Account:</span>
                    <span className="font-semibold text-right max-w-[65%]">
                      {getDestinationDisplayName()}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-blue-200/50">
                    <span className="text-slate-500">Amount:</span>
                    <span className="text-base font-bold text-[#16803D]">
                      ${numAmount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Frequency & Timing:</span>
                    <span className="font-semibold">
                      {deliverySpeed === 'standard' ? 'Standard ACH (Pending)' : 'One-time / Immediately'}
                    </span>
                  </div>
                </div>
              </div>

              {exceedsBalance && (
                <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Notice: Available balance in {fromAccount.name} is ${fromAvailable.toFixed(2)}. Proceeding may result in a declined (failed) transaction receipt.
                  </span>
                </div>
              )}

              {/* Security and Transfer Assurance */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#1769C2] shrink-0" />
                <span>Simulated Demo Transfer protected by USAA Secure Electronic Transfer Guarantee. Please review details before confirming.</span>
              </div>

              <div className="sticky bottom-0 bg-white pt-3 pb-1 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setStep('input')}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleRequestVerificationCode}
                  className="px-6 py-2 text-sm font-semibold text-white bg-[#16803D] hover:bg-[#136b33] rounded-lg transition-colors shadow-sm flex items-center gap-2 disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{loading ? 'Sending Code...' : 'Confirm & Transfer'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Email Security Code Verification */}
          {step === 'verify' && (
            <form onSubmit={handleExecuteTransfer} className="space-y-4">
              <div className="text-center space-y-1.5 pt-1">
                <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-200 text-[#1769C2] flex items-center justify-center mx-auto">
                  <Mail className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-[#102D4F]">
                  Enter Email Verification Code
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                  To complete this transfer, enter the 6-digit security code sent to{' '}
                  <strong className="text-[#082F53]">
                    {verifiedEmail || customerEmail || 'your email'}
                  </strong>.
                </p>
              </div>

              {/* Compact Transfer Summary */}
              <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <div className="min-w-0 pr-2">
                  <span className="block text-[11px] text-slate-500">Transferring to</span>
                  <span className="block font-semibold text-[#102D4F] truncate">
                    {getDestinationDisplayName()}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="block text-[11px] text-slate-500">Amount</span>
                  <span className="block font-bold text-sm text-[#16803D] tabular-nums">
                    ${numAmount.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* 6-Digit Code Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="transfer-otp-input"
                    className="text-xs font-semibold text-[#102D4F]"
                  >
                    6-Digit Verification Code
                  </label>
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                    {otpSecondsLeft > 0
                      ? `Expires in ${Math.floor(otpSecondsLeft / 60)}:${String(
                          otpSecondsLeft % 60
                        ).padStart(2, '0')}`
                      : 'Code expired'}
                  </span>
                </div>
                <input
                  id="transfer-otp-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                  value={verificationCode}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setVerificationCode(digits);
                    if (error) setError(null);
                  }}
                  placeholder="••••••"
                  className="w-full py-3 px-4 border-2 border-slate-300 focus:border-[#1769C2] rounded-xl text-center text-2xl font-mono font-bold tracking-[0.45em] text-[#082F53] bg-white focus:outline-none focus:ring-2 focus:ring-[#1769C2]/20"
                />
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-500">
                    Didn&apos;t receive the code?
                  </span>
                  <button
                    type="button"
                    disabled={loading || resendCooldown > 0}
                    onClick={handleRequestVerificationCode}
                    className="inline-flex items-center gap-1 font-semibold text-[#1769C2] hover:text-[#0F4C92] disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>
                      {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="p-3.5 bg-blue-50/70 rounded-xl border border-blue-200 text-xs text-[#102D4F] flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#1769C2] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#082F53]">Email Verification Required</p>
                  <p className="text-slate-600 mt-0.5 leading-relaxed">
                    Your 6-digit security code was sent exclusively to{' '}
                    <strong className="text-[#082F53]">{verifiedEmail}</strong>. Check your email inbox and enter the code above to complete this transfer.
                  </p>
                </div>
              </div>

              <div className="sticky bottom-0 bg-white pt-3 pb-1 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setError(null);
                    setStep('confirm');
                  }}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  disabled={loading || verificationCode.length !== 6}
                  className="px-6 py-2 text-sm font-semibold text-white bg-[#16803D] hover:bg-[#136b33] rounded-lg transition-colors shadow-sm flex items-center gap-2 disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{loading ? 'Verifying & Completing...' : 'Complete Transfer'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Step 3: Transaction Receipt Page (Completed, Pending, or Failed) */}
          {step === 'success' && receiptData && (
            <div className="flex flex-col">
              {/* Top Navy Status Hero */}
              <div className="bg-[#082F53] px-5 pt-3 pb-7 text-white text-center relative">
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('input');
                      setReceiptData(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-white/90 hover:text-white transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>New Transfer</span>
                  </button>
                  <UsaaLogo variant="light" layout="stacked" size="sm" />
                  <div className="w-20 text-right">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                      {receiptData.status === 'completed'
                        ? 'Receipt'
                        : receiptData.status === 'pending'
                        ? 'Pending'
                        : 'Declined'}
                    </span>
                  </div>
                </div>

                {receiptData.status === 'completed' && (
                  <>
                    <div className="w-16 h-16 bg-[#2EB818] text-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-md">
                      <Check className="w-9 h-9 stroke-[3]" />
                    </div>
                    <h4 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                      Transfer Successful!
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-200 mt-1">
                      Your money has been transferred.
                    </p>
                  </>
                )}

                {receiptData.status === 'pending' && (
                  <>
                    <div className="w-16 h-16 bg-[#D97706] text-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-md">
                      <Clock className="w-8 h-8 stroke-[2.5]" />
                    </div>
                    <h4 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                      Transfer Pending
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-200 mt-1">
                      Your transfer is queued for standard clearing.
                    </p>
                  </>
                )}

                {receiptData.status === 'failed' && (
                  <>
                    <div className="w-16 h-16 bg-[#DC2626] text-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-md">
                      <X className="w-9 h-9 stroke-[3]" />
                    </div>
                    <h4 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                      Transfer Failed
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-200 mt-1">
                      This transfer could not be completed.
                    </p>
                  </>
                )}
              </div>

              {/* Light Canvas with Crisp Receipt Detail Card */}
              <div className="p-4 sm:p-5 space-y-4">
                <div className="bg-white rounded-2xl border border-[#DCE5EE] shadow-sm divide-y divide-[#E4ECF3] overflow-hidden">
                  {/* Row 1: Confirmation Number + Copy */}
                  <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block text-xs text-[#475569] font-medium">
                        Confirmation Number
                      </span>
                      <span className="block text-sm sm:text-base font-bold text-[#0A2F5A] tracking-tight break-all mt-0.5 tabular-nums">
                        {receiptData.reference}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyReference}
                      className="shrink-0 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1769C2] hover:text-[#0F4C92] transition-colors px-2 py-1 rounded-md hover:bg-blue-50"
                    >
                      {copiedRef ? (
                        <>
                          <Check className="w-4 h-4 text-[#2EB818]" />
                          <span className="text-[#2EB818]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Row 2: Transfer Date | Time */}
                  <div className="px-4 py-3.5 grid grid-cols-2 divide-x divide-[#E4ECF3]">
                    <div className="pr-3">
                      <span className="block text-xs text-[#475569] font-medium">
                        Transfer Date
                      </span>
                      <span className="block text-sm sm:text-[15px] font-bold text-[#0A2F5A] mt-0.5">
                        {receiptData.date}
                      </span>
                    </div>
                    <div className="pl-4">
                      <span className="block text-xs text-[#475569] font-medium">
                        Time
                      </span>
                      <span className="block text-sm sm:text-[15px] font-bold text-[#0A2F5A] mt-0.5">
                        {receiptData.timeOnly}
                      </span>
                    </div>
                  </div>

                  {/* Row 3: From Account + Stacked USAA Emblem */}
                  <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block text-xs text-[#475569] font-medium">
                        From Account
                      </span>
                      <span className="block text-sm sm:text-[15px] font-bold text-[#0A2F5A] mt-0.5 leading-snug">
                        {receiptData.fromTitle}
                      </span>
                      <span className="block text-xs sm:text-sm font-bold text-[#0A2F5A] tracking-wider mt-0.5 tabular-nums">
                        {receiptData.fromMask}
                      </span>
                    </div>
                    <UsaaLogo variant="dark" layout="stacked" size="sm" className="shrink-0" />
                  </div>

                  {/* Row 4: To Recipient */}
                  <div className="px-4 py-3.5">
                    <span className="block text-xs text-[#475569] font-medium">
                      To Recipient
                    </span>
                    <span className="block text-sm sm:text-[15px] font-bold text-[#0A2F5A] mt-0.5">
                      {receiptData.recipientDisplay}
                    </span>
                  </div>

                  {/* Row 5: To Account + Right Institution Mark */}
                  <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block text-xs text-[#475569] font-medium">
                        To Account
                      </span>
                      <span className="block text-sm sm:text-[15px] font-bold text-[#0A2F5A] mt-0.5 leading-snug">
                        {receiptData.toTitle}
                      </span>
                      {receiptData.toMask && (
                        <span className="block text-xs sm:text-sm font-bold text-[#0A2F5A] tracking-wider mt-0.5 tabular-nums">
                          {receiptData.toMask}
                        </span>
                      )}
                    </div>
                    {receiptData.toIsUsaa ? (
                      <UsaaLogo variant="dark" layout="stacked" size="sm" className="shrink-0" />
                    ) : (
                      <div className="shrink-0 w-10 h-10 rounded-lg bg-[#F1F5F9] border border-[#DCE5EE] flex items-center justify-center text-[#0A2F5A]">
                        <Building2 className="w-5 h-5" />
                      </div>
                    )}
                  </div>

                  {/* Row 6: Amount */}
                  <div className="px-4 py-3.5">
                    <span className="block text-xs text-[#475569] font-medium">
                      Amount
                    </span>
                    <span
                      className={`block text-lg font-bold tabular-nums mt-0.5 ${
                        receiptData.status === 'failed' ? 'text-red-700' : 'text-[#0A2F5A]'
                      }`}
                    >
                      ${receiptData.amount.toFixed(2)}
                    </span>
                  </div>

                  {/* Row 7: Transfer Type */}
                  <div className="px-4 py-3.5">
                    <span className="block text-xs text-[#475569] font-medium">
                      Transfer Type
                    </span>
                    <span className="block text-sm sm:text-[15px] font-bold text-[#0A2F5A] mt-0.5">
                      {receiptData.transferTypeLabel}
                    </span>
                  </div>

                  {/* Conditional Status / Failure Reason Notice */}
                  {receiptData.statusReason && (
                    <div
                      className={`px-4 py-3 text-xs leading-snug ${
                        receiptData.status === 'failed'
                          ? 'bg-red-50 text-red-800'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      <strong className="block font-semibold uppercase text-[10px] tracking-wider mb-0.5">
                        {receiptData.status === 'failed' ? 'Decline / Failure Reason' : 'Settlement Notice'}
                      </strong>
                      <span>{receiptData.statusReason}</span>
                    </div>
                  )}
                </div>

                {downloadNotice && (
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs text-center font-medium">
                    {downloadNotice}
                  </div>
                )}

                {/* Primary Done Button matching Receipt Mockup */}
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="w-full py-3 rounded-full bg-gradient-to-b from-[#0E437A] to-[#062446] hover:from-[#135191] hover:to-[#082F53] text-white font-bold text-sm shadow-md transition-all cursor-pointer"
                >
                  Done
                </button>

                {/* Cross-Device Receipt Downloads, Share, Print & Try Again */}
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadPdfReceipt}
                      className="py-2 px-3 bg-white border border-[#C7D6E6] hover:bg-slate-50 text-[#0A2F5A] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                    >
                      <Download className="w-3.5 h-3.5 text-[#1769C2]" />
                      <span>Download PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadPngReceipt}
                      className="py-2 px-3 bg-white border border-[#C7D6E6] hover:bg-slate-50 text-[#0A2F5A] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                    >
                      <ImageDown className="w-3.5 h-3.5 text-[#1769C2]" />
                      <span>Save Image (PNG)</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadConfirmation}
                      className="flex-1 min-w-[115px] py-1.5 px-2.5 bg-white border border-[#DCE5EE] text-slate-700 hover:bg-slate-50 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-600" />
                      <span>Save .TXT</span>
                    </button>
                    {canShareOnDevice && (
                      <button
                        type="button"
                        onClick={handleShareReceipt}
                        className="py-1.5 px-2.5 bg-white border border-[#DCE5EE] rounded-lg text-[11px] font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1 transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5 text-slate-600" />
                        <span>Share</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="py-1.5 px-2.5 bg-white border border-[#DCE5EE] rounded-lg text-[11px] font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5 text-slate-600" />
                      <span>Print</span>
                    </button>
                    {receiptData.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => {
                          setStep('input');
                          setReceiptData(null);
                        }}
                        className="py-1.5 px-3 border border-amber-300 bg-amber-50 text-amber-800 font-semibold text-[11px] rounded-lg hover:bg-amber-100 transition-colors"
                      >
                        Try Again
                      </button>
                    )}
                  </div>
                </div>

                {/* Security Footer */}
                <div className="pt-1 pb-1 flex items-center justify-center gap-2 text-[#1769C2]">
                  <ShieldCheck className="w-5 h-5 shrink-0 fill-[#1769C2] text-white" />
                  <div className="text-center leading-tight">
                    <span className="block text-xs font-semibold">
                      Your security is our priority.
                    </span>
                    <span className="block text-xs font-bold tracking-wide">USAA</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
