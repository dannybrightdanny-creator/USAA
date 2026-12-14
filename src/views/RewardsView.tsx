import React, { useState } from 'react';
import { Award, Gift, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';

export const RewardsView: React.FC = () => {
  const [points, setPoints] = useState(18450);
  const [redeemedNotice, setRedeemedNotice] = useState<string | null>(null);

  const handleRedeem = (cost: number, label: string) => {
    if (points >= cost) {
      setPoints(points - cost);
      setRedeemedNotice(`Successfully redeemed ${cost.toLocaleString()} points for ${label}!`);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102D4F]">USAA Member Rewards®</h1>
          <p className="text-xs text-[#60758F]">Earn points on everyday card purchases and redeem for cash back, travel, or gift cards.</p>
        </div>
      </div>

      {redeemedNotice && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>{redeemedNotice}</span>
          </div>
          <button onClick={() => setRedeemedNotice(null)} className="font-bold underline text-emerald-900">
            Dismiss
          </button>
        </div>
      )}

      {/* Rewards Hero Banner */}
      <div className="bg-gradient-to-r from-[#082F53] via-[#103D66] to-[#1769C2] text-white p-6 rounded-xl shadow-md flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-amber-300">
            Current Reward Balance
          </span>
          <div className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
            {points.toLocaleString()} <span className="text-lg font-medium text-blue-200">Points</span>
          </div>
          <p className="text-xs text-blue-100 mt-1">
            Estimated Cash Back Value: ${(points * 0.01).toFixed(2)} USD
          </p>
        </div>
        <button
          onClick={() => handleRedeem(10000, '$100 Statement Credit')}
          disabled={points < 10000}
          className="px-6 py-3 bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold text-xs rounded-lg transition-colors shadow shrink-0 disabled:opacity-50"
        >
          Redeem 10,000 Pts ($100 Credit)
        </button>
      </div>

      {/* Redemption Catalog */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-[#E0E8F0] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-[#1769C2] uppercase tracking-wider">Cash Back</div>
            <h4 className="text-sm font-bold text-[#102D4F] mt-1">$50 Statement Credit</h4>
            <p className="text-xs text-slate-500 mt-1">Applies instantly to your USAA Visa Signature® account.</p>
          </div>
          <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-100">
            <span className="font-bold text-xs text-slate-800">5,000 pts</span>
            <button
              onClick={() => handleRedeem(5000, '$50 Statement Credit')}
              disabled={points < 5000}
              className="px-3 py-1.5 bg-[#082F53] text-white text-xs font-semibold rounded hover:bg-[#103E6B] disabled:opacity-50"
            >
              Redeem
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E0E8F0] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Gift Cards</div>
            <h4 className="text-sm font-bold text-[#102D4F] mt-1">$50 Amazon / Target Gift Card</h4>
            <p className="text-xs text-slate-500 mt-1">Instant electronic delivery to your registered demo email.</p>
          </div>
          <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-100">
            <span className="font-bold text-xs text-slate-800">5,000 pts</span>
            <button
              onClick={() => handleRedeem(5000, '$50 E-Gift Card')}
              disabled={points < 5000}
              className="px-3 py-1.5 bg-[#082F53] text-white text-xs font-semibold rounded hover:bg-[#103E6B] disabled:opacity-50"
            >
              Redeem
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E0E8F0] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-purple-700 uppercase tracking-wider">Military Charity</div>
            <h4 className="text-sm font-bold text-[#102D4F] mt-1">USO & Wounded Warrior Donation</h4>
            <p className="text-xs text-slate-500 mt-1">Support service members and their families with tax deductible donation.</p>
          </div>
          <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-100">
            <span className="font-bold text-xs text-slate-800">2,500 pts</span>
            <button
              onClick={() => handleRedeem(2500, '$25 Military Charity Donation')}
              disabled={points < 2500}
              className="px-3 py-1.5 bg-[#082F53] text-white text-xs font-semibold rounded hover:bg-[#103E6B] disabled:opacity-50"
            >
              Donate $25
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
