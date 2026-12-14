import React, { useState } from 'react';
import { Shield, CheckCircle2, Car, Home, AlertCircle, FilePlus } from 'lucide-react';

export const InsuranceView: React.FC = () => {
  const [claimFiled, setClaimFiled] = useState(false);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102D4F]">USAA Insurance Policies</h1>
          <p className="text-xs text-[#60758F]">Review your active coverage, download insurance ID cards, or report an incident.</p>
        </div>
        <button
          onClick={() => setClaimFiled(true)}
          className="px-4 py-2 bg-[#1769C2] hover:bg-[#1258a3] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <FilePlus className="w-4 h-4" />
          File a Simulated Claim
        </button>
      </div>

      {claimFiled && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Simulated Auto Claim #CLM-2026-9912 created. A claims adjuster will review within 24 hours.</span>
          </div>
          <button onClick={() => setClaimFiled(false)} className="font-bold underline text-emerald-900">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Auto Policy */}
        <div className="bg-white rounded-xl border border-[#E0E8F0] p-6 shadow-xs space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#082F53] flex items-center justify-center">
                <Car className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#102D4F]">USAA Auto Insurance</h3>
                <div className="text-xs text-slate-400 font-mono">Policy #AUT-88910-TX</div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              Active Coverage
            </span>
          </div>

          <div className="text-xs space-y-2 border-t border-slate-100 pt-3">
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Covered Vehicle:</span>
              <span className="font-semibold text-slate-800">2024 Ford F-150 Lariat</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Bodily Injury:</span>
              <span className="font-semibold text-slate-800">$250,000 / $500,000</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Collision Deductible:</span>
              <span className="font-semibold text-slate-800">$500.00</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Roadside Assistance:</span>
              <span className="font-semibold text-emerald-700">Included (24/7 Nationwide)</span>
            </div>
          </div>
        </div>

        {/* Homeowners / Renters Policy */}
        <div className="bg-white rounded-xl border border-[#E0E8F0] p-6 shadow-xs space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#082F53] flex items-center justify-center">
                <Home className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#102D4F]">Homeowners Protection</h3>
                <div className="text-xs text-slate-400 font-mono">Policy #HOM-44021-TX</div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              Active Coverage
            </span>
          </div>

          <div className="text-xs space-y-2 border-t border-slate-100 pt-3">
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Dwelling Protection:</span>
              <span className="font-semibold text-slate-800">$450,000</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Personal Property:</span>
              <span className="font-semibold text-slate-800">$225,000</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Personal Liability:</span>
              <span className="font-semibold text-slate-800">$500,000</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Military Uniform Replacement:</span>
              <span className="font-semibold text-emerald-700">No Deductible</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
