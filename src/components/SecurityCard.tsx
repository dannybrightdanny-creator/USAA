import React from 'react';
import { ChevronRight } from 'lucide-react';

interface SecurityCardProps {
  onLearnMore: () => void;
}

export const SecurityCard: React.FC<SecurityCardProps> = ({ onLearnMore }) => {
  return (
    <div className="bg-white rounded-lg border border-[#E0E8F0] shadow-xs p-5">
      <div className="flex items-start gap-4">
        {/* Navy Dual-tone Shield Icon matching reference */}
        <div className="shrink-0 w-11 h-11 rounded-full bg-[#EAF2F9] flex items-center justify-center">
          <svg
            viewBox="0 0 24 28"
            className="w-6 h-7"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Left half dark navy */}
            <path
              d="M12 1L2 5V12.5C2 18.5 6.3 24.1 12 25.5V1Z"
              fill="#082F53"
            />
            {/* Right half lighter accent navy */}
            <path
              d="M12 1L22 5V12.5C22 18.5 17.7 24.1 12 25.5V1Z"
              fill="#164C79"
            />
          </svg>
        </div>

        {/* Content */}
        <div className="flex-1">
          <h4 className="text-sm sm:text-base font-bold text-[#102D4F]">
            Your Security Matters
          </h4>
          <p className="mt-1 text-xs text-[#60758F] leading-relaxed">
            USAA uses advanced security features to help protect your information and accounts.
          </p>
          <button
            onClick={onLearnMore}
            className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#1769C2] hover:text-[#0f4e91] transition-colors"
          >
            Learn more
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
