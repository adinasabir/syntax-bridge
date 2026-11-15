import React, { useState } from 'react';

interface SyntaxBridgeLogoProps {
  className?: string;
}

const LOGO_SRC = '/assets/aistudio/SyntaxBridge_Laptop_Logo__15__8d18c358.png';

export const SyntaxBridgeLogo: React.FC<SyntaxBridgeLogoProps> = ({ className = 'w-10 h-10' }) => {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={className}
      >
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="16.5"
          className="fill-[#FFFFFF] stroke-[#D1D5DB] dark:fill-[#1F2226] dark:stroke-[#454A52]"
          strokeWidth="1.5"
        />
        <path
          d="M8.5 22.5H27.5"
          className="stroke-[#111827] dark:stroke-[#ECEFF4]"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M11 22.5C11 15.2 25 15.2 25 22.5"
          stroke="#F59E0B"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M11.5 11.5L7.5 15L11.5 18.5"
          stroke="#0284C7"
          className="dark:stroke-[#38BDF8]"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M24.5 11.5L28.5 15L24.5 18.5"
          stroke="#0284C7"
          className="dark:stroke-[#38BDF8]"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <span
      className={`relative inline-block rounded-full overflow-hidden bg-[#0A1437] ring-1 ring-[#D1D5DB] dark:ring-[#454A52] shrink-0 ${className}`}
    >
      <img
        src={LOGO_SRC}
        alt="SYNTAX BRIDGE logo"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="absolute max-w-none pointer-events-none select-none"
        style={{
          width: '150.63%',
          height: 'auto',
          left: '-24.37%',
          top: '-14.64%',
        }}
      />
    </span>
  );
};
