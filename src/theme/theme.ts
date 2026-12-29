export const COLORS = {
  obsidian: '#031D1D',
  primaryDark: '#042F2E',
  primary: '#0F766E',
  primaryBright: '#0D9488',
  accent: '#2DD4BF',
  primaryLight: '#CCFBF1',
  primarySoft: '#F0FDFA',
  bg: '#F2F6F9',
  surface: '#FFFFFF',
  surfaceAlt: '#F8FAFC',
  ink: '#0B1324',
  inkSecondary: '#475569',
  muted: '#64748B',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  success: '#059669',
  successBg: '#ECFDF5',
  warning: '#D97706',
  warningBg: '#FFFBEB',
  danger: '#E11D48',
  dangerBg: '#FFF1F2',
  info: '#2563EB',
  infoBg: '#EFF6FF',
  purple: '#7C3AED',
  purpleBg: '#F5F3FF',
};

export const GRADIENTS = {
  hero: ['#031D1D', '#064E3B', '#0F766E'] as const,
  tealBtn: ['#0F766E', '#0D9488'] as const,
  adminHero: ['#0B1324', '#0F172A', '#0F766E'] as const,
  clinicianHero: ['#042F2E', '#0E5A58', '#115E59'] as const,
};

export const SHADOW = {
  card: {
    shadowColor: '#0B1324',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.055,
    shadowRadius: 12,
    elevation: 3,
  },
  elevated: {
    shadowColor: '#042F2E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 8,
  },
  dock: {
    shadowColor: '#0B1324',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 12,
  },
};
