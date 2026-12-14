import React, { useState } from 'react';
import { User, Shield, KeyRound, Smartphone, MapPin, Mail, Phone, CheckCircle2 } from 'lucide-react';
import { User as UserType } from '../types';

interface MemberServicesViewProps {
  user: UserType | null;
  onUpdateProfile: (updated: Partial<UserType>) => void;
}

export const MemberServicesView: React.FC<MemberServicesViewProps> = ({
  user,
  onUpdateProfile
}) => {
  const [phone, setPhone] = useState(user?.phone || '(210) 555-0192');
  const [email, setEmail] = useState(user?.email || 'dannybrightdanny@gmail.com');
  const [address, setAddress] = useState(user?.address || '9800 Fredericksburg Rd, San Antonio, TX 78288');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [savedMsg, setSavedMsg] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({ phone, email, address });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 3000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div>
        <h1 className="text-2xl font-bold text-[#102D4F]">Member Profile & Security Settings</h1>
        <p className="text-xs text-[#60758F]">Manage contact info, multi-factor authentication, and security preferences.</p>
      </div>

      {savedMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Profile preferences and security settings updated successfully!</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Contact info form */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#E0E8F0] p-6 shadow-xs space-y-5">
          <h3 className="text-sm font-bold text-[#102D4F] flex items-center gap-2">
            <User className="w-4 h-4 text-[#1769C2]" />
            Personal & Contact Information
          </h3>

          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#102D4F] mb-1">First Name</label>
                <input
                  type="text"
                  disabled
                  value={user?.firstName || 'Danny'}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-500 font-medium cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#102D4F] mb-1">Last Name</label>
                <input
                  type="text"
                  disabled
                  value={user?.lastName || 'Vance'}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-500 font-medium cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#102D4F] mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#102D4F] mb-1">Primary Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#102D4F] mb-1">Mailing Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1769C2]"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 bg-[#082F53] hover:bg-[#0c3c69] text-white font-semibold rounded-lg shadow-xs transition-colors"
            >
              Save Profile Changes
            </button>
          </form>
        </div>

        {/* Security & 2FA Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-xl border border-[#E0E8F0] p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-[#102D4F] flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-600" />
              Security & Authentication
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <div className="font-semibold text-[#102D4F]">Two-Factor Authentication (2FA)</div>
                  <div className="text-[11px] text-slate-500">Require SMS or authenticator code at sign-in</div>
                </div>
                <input
                  type="checkbox"
                  checked={twoFactorEnabled}
                  onChange={(e) => setTwoFactorEnabled(e.target.checked)}
                  className="w-4 h-4 text-[#1769C2] rounded"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="font-semibold text-[#102D4F]">Active Authorized Sessions</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  • Chrome 130 on MacOS (Current Session, San Antonio TX)<br />
                  • USAA Mobile App on iPhone 15 (San Antonio TX)
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="font-semibold text-[#102D4F]">Member Since</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Honored Member since {user?.memberSince || '2018'} (USAA Federal Savings Bank)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
