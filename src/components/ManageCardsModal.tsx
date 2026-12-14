import React, { useState, useEffect } from 'react';
import { X, Lock, Unlock, CreditCard, ShieldCheck, Plane, Award, AlertCircle } from 'lucide-react';
import { BankAccount } from '../types';

interface ManageCardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  creditCard: BankAccount | undefined;
  onToggleLock: (cardId: string) => void;
}

export const ManageCardsModal: React.FC<ManageCardsModalProps> = ({
  isOpen,
  onClose,
  creditCard,
  onToggleLock
}) => {
  const [locked, setLocked] = useState(creditCard?.locked ?? false);
  const [travelNoticeSet, setTravelNoticeSet] = useState(false);
  const [rewardsRedeemed, setRewardsRedeemed] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    setLocked(creditCard?.locked ?? false);
  }, [creditCard?.locked, isOpen]);

  if (!isOpen || !creditCard) return null;

  const handleToggle = async () => {
    try {
      const res = await fetch('/api/cards/toggle-lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId: creditCard.id })
      });
      const data = await res.json();
      setLocked(data.locked);
      setStatusMessage(data.message);
      onToggleLock(creditCard.id);
    } catch {
      setLocked(!locked);
      onToggleLock(creditCard.id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-[#E0E8F0]">
        <div className="bg-[#082F53] px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-200" />
            <h3 className="text-lg font-bold">Manage Cards & Security</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-300 hover:text-white rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {statusMessage && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Realistic USAA Card Graphic */}
          <div className="relative h-44 rounded-xl bg-gradient-to-tr from-[#062440] via-[#09355E] to-[#124C82] p-5 text-white shadow-xl flex flex-col justify-between overflow-hidden border border-white/20">
            <div className="absolute right-0 top-0 w-32 h-32 bg-blue-400/10 rounded-full blur-2xl pointer-events-none" />
            <div className="flex justify-between items-start">
              <span className="font-bold tracking-wider text-sm">USAA Federal Savings Bank</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white/20 uppercase tracking-widest">
                {locked ? 'Card Locked' : 'Active'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-9 h-7 rounded bg-amber-300/80 border border-amber-400 shadow-inner flex items-center justify-center text-[8px] font-mono font-bold text-amber-900">
                CHIP
              </div>
              <div className="text-xs text-blue-200">Contactless )))</div>
            </div>

            <div>
              <div className="font-mono text-base tracking-widest text-slate-100">
                •••• •••• •••• {creditCard.accountNumber.replace(/[^0-9]/g, '') || '9010'}
              </div>
              <div className="flex justify-between items-end mt-2 text-xs">
                <span className="font-medium tracking-wide uppercase">Danny Vance</span>
                <span className="font-bold text-sm tracking-wider text-blue-200">VISA SIGNATURE</span>
              </div>
            </div>
          </div>

          {/* Quick Security Controls */}
          <div className="space-y-3">
            {/* Lock / Freeze Switch */}
            <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center ${locked ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'}`}>
                  {locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                </div>
                <div>
                  <div className="text-sm font-bold text-[#102D4F]">Lock This Card</div>
                  <div className="text-xs text-slate-500">Instantly block new purchases and ATM withdrawals</div>
                </div>
              </div>
              <button
                onClick={handleToggle}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  locked ? 'bg-red-600 text-white shadow-sm' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}
              >
                {locked ? 'LOCKED' : 'ACTIVE'}
              </button>
            </div>

            {/* Travel Notification */}
            <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Plane className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#102D4F]">Travel Notifications</div>
                  <div className="text-xs text-slate-500">Notify USAA when traveling domestically or abroad</div>
                </div>
              </div>
              <button
                onClick={() => {
                  setTravelNoticeSet(!travelNoticeSet);
                  setStatusMessage(travelNoticeSet ? 'Travel notice removed.' : 'Travel notice activated: Texas & International.');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  travelNoticeSet ? 'bg-blue-600 text-white' : 'border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {travelNoticeSet ? 'Notice Active' : 'Set Notice'}
              </button>
            </div>

            {/* Rewards Points */}
            <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#102D4F]">USAA Rewards Points</div>
                  <div className="text-xs text-slate-500">18,450 points available ($184.50 cash value)</div>
                </div>
              </div>
              <button
                onClick={() => {
                  setRewardsRedeemed(true);
                  setStatusMessage('Redeemed $184.50 cash back credit applied to USAA Checking!');
                }}
                disabled={rewardsRedeemed}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white disabled:opacity-50"
              >
                {rewardsRedeemed ? 'Redeemed' : 'Redeem $184.50'}
              </button>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-full py-2.5 bg-[#082F53] text-white font-semibold text-sm rounded-lg hover:bg-[#0c3c69]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
