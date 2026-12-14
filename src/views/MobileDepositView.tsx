import React from 'react';
import { Camera, CheckCircle2, ShieldCheck, ArrowRight, HelpCircle } from 'lucide-react';
import { BankAccount } from '../types';

interface MobileDepositViewProps {
  accounts: BankAccount[];
  onOpenDepositModal: () => void;
}

export const MobileDepositView: React.FC<MobileDepositViewProps> = ({
  accounts,
  onOpenDepositModal
}) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102D4F]">USAA Mobile Deposit®</h1>
          <p className="text-xs text-[#60758F]">Deposit checks securely right from your device with instant simulated confirmation.</p>
        </div>
        <button
          onClick={onOpenDepositModal}
          className="px-4 py-2 bg-[#1769C2] hover:bg-[#1258a3] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <Camera className="w-4 h-4" />
          Deposit a Check Now
        </button>
      </div>

      {/* Hero Banner for Mobile Deposit */}
      <div className="bg-gradient-to-r from-[#082F53] to-[#164C79] text-white rounded-xl p-6 shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <span className="text-[10px] px-2 py-0.5 rounded bg-white/20 uppercase tracking-widest font-bold">
            Simulated Feature
          </span>
          <h2 className="text-xl font-bold">Quick, secure check deposits anytime</h2>
          <p className="text-xs text-blue-100 leading-relaxed">
            Take a simulated photo of the front and endorsed back of your check. The first $200.00 is immediately made available in your demo account.
          </p>
        </div>
        <button
          onClick={onOpenDepositModal}
          className="px-6 py-3 bg-white text-[#082F53] hover:bg-blue-50 font-bold text-xs rounded-lg transition-colors shrink-0 shadow"
        >
          Start Check Capture →
        </button>
      </div>

      {/* Guidelines & Limits */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-[#E0E8F0] p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#102D4F] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Check Endorsement Instructions
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            On the back of the check, clearly sign your name in ink and write directly beneath it:
          </p>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded font-mono text-xs text-slate-800 font-semibold text-center">
            "For USAA Mobile Deposit Only"
          </div>
          <div className="text-[11px] text-slate-500">
            Deposits without this endorsement may be delayed or returned.
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E0E8F0] p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#102D4F] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1769C2]" />
            Your Simulated Deposit Limits
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Daily Deposit Limit:</span>
              <span className="font-bold text-[#102D4F]">$10,000.00</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">30-Day Rolling Limit:</span>
              <span className="font-bold text-[#102D4F]">$50,000.00</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Immediate Funds Credit:</span>
              <span className="font-bold text-emerald-700">$200.00 instantaneous</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
