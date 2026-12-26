import React from 'react';

export interface RegionVisualTheme {
  accentText: string;
  softBg: string;
  softBorder: string;
  activeRing: string;
  stoneActive: string;
  stoneCompleted: string;
  progressBar: string;
}

const REGION_THEMES: Record<string, RegionVisualTheme> = {
  html_island: {
    accentText: 'text-emerald-700',
    softBg: 'bg-emerald-50/70',
    softBorder: 'border-emerald-200',
    activeRing: 'ring-emerald-100',
    stoneActive: 'bg-emerald-500 border-emerald-700 text-white',
    stoneCompleted: 'bg-emerald-600 border-emerald-800 text-white',
    progressBar: 'bg-emerald-500',
  },
  css_plains: {
    accentText: 'text-sky-700',
    softBg: 'bg-sky-50/70',
    softBorder: 'border-sky-200',
    activeRing: 'ring-sky-100',
    stoneActive: 'bg-sky-500 border-sky-700 text-white',
    stoneCompleted: 'bg-sky-600 border-sky-800 text-white',
    progressBar: 'bg-sky-500',
  },
  kotlin_valley: {
    accentText: 'text-indigo-700',
    softBg: 'bg-indigo-50/70',
    softBorder: 'border-indigo-200',
    activeRing: 'ring-indigo-100',
    stoneActive: 'bg-indigo-500 border-indigo-700 text-white',
    stoneCompleted: 'bg-indigo-600 border-indigo-800 text-white',
    progressBar: 'bg-indigo-500',
  },
  js_mountains: {
    accentText: 'text-amber-700',
    softBg: 'bg-amber-50/70',
    softBorder: 'border-amber-200',
    activeRing: 'ring-amber-100',
    stoneActive: 'bg-amber-500 border-amber-700 text-white',
    stoneCompleted: 'bg-amber-600 border-amber-800 text-white',
    progressBar: 'bg-amber-500',
  },
  react_forest: {
    accentText: 'text-teal-700',
    softBg: 'bg-teal-50/70',
    softBorder: 'border-teal-200',
    activeRing: 'ring-teal-100',
    stoneActive: 'bg-teal-500 border-teal-700 text-white',
    stoneCompleted: 'bg-teal-600 border-teal-800 text-white',
    progressBar: 'bg-teal-500',
  },
  git_harbor: {
    accentText: 'text-slate-700',
    softBg: 'bg-slate-100/80',
    softBorder: 'border-slate-300',
    activeRing: 'ring-slate-200',
    stoneActive: 'bg-slate-700 border-slate-900 text-white',
    stoneCompleted: 'bg-slate-800 border-slate-950 text-white',
    progressBar: 'bg-slate-700',
  },
};

export function getRegionTheme(regionId: string): RegionVisualTheme {
  return REGION_THEMES[regionId] || REGION_THEMES.html_island;
}

interface RegionEmblemProps {
  regionId: string;
  size?: number;
}

export const RegionEmblem: React.FC<RegionEmblemProps> = ({ regionId, size = 36 }) => {
  if (regionId === 'html_island') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#ECFDF5" />
        <path d="M16 30L18 14H22L24 30H16Z" fill="#059669" />
        <rect x="17" y="10" width="6" height="4" rx="1" fill="#0F172A" />
        <circle cx="20" cy="8" r="2" fill="#F59E0B" />
        <path d="M10 31H30" stroke="#047857" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (regionId === 'css_plains') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#F0F9FF" />
        <rect x="9" y="23" width="22" height="6" rx="2" fill="#0284C7" />
        <rect x="12" y="16" width="16" height="5" rx="2" fill="#38BDF8" />
        <rect x="15" y="10" width="10" height="4" rx="2" fill="#0369A1" />
      </svg>
    );
  }

  if (regionId === 'kotlin_valley') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#EEF2FF" />
        <path d="M11 11H29L20 20L29 29H11V11Z" fill="#4F46E5" />
        <path d="M11 29L20 20L29 29H11Z" fill="#818CF8" />
      </svg>
    );
  }

  if (regionId === 'js_mountains') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#FFFBEB" />
        <path d="M8 29L17 13L23 22L27 17L33 29H8Z" fill="#D97706" />
        <path d="M17 13L20.5 18.5L15 20L17 13Z" fill="#FEF3C7" />
        <circle cx="29" cy="11" r="2.5" fill="#F59E0B" />
      </svg>
    );
  }

  if (regionId === 'react_forest') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#F0FDFA" />
        <ellipse cx="20" cy="20" rx="11" ry="4.5" stroke="#0D9488" strokeWidth="2" />
        <ellipse
          cx="20"
          cy="20"
          rx="11"
          ry="4.5"
          transform="rotate(60 20 20)"
          stroke="#0D9488"
          strokeWidth="2"
        />
        <ellipse
          cx="20"
          cy="20"
          rx="11"
          ry="4.5"
          transform="rotate(120 20 20)"
          stroke="#0D9488"
          strokeWidth="2"
        />
        <circle cx="20" cy="20" r="2.8" fill="#0F766E" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#F1F5F9" />
      <circle cx="14" cy="12" r="3" fill="#334155" />
      <circle cx="14" cy="28" r="3" fill="#334155" />
      <circle cx="26" cy="20" r="3" fill="#059669" />
      <path d="M14 15V25M14 15C14 20 26 16 26 17" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
};
