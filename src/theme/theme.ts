// Exact architectural clinical design tokens synced 1:1 with HealthSphere Web (index.css)
export const COLORS = {
  // Primary Brand
  primary: '#0F766E',       // teal-700 (exact Web .btn-primary)
  primaryHover: '#115E59',  // teal-800
  primaryLight: '#CCFBF1',  // teal-100
  primarySoft: '#F0FDFA',   // teal-50
  primaryRing: '#99F6E4',   // teal-200
  accent: '#0D9488',        // teal-600 (Health[Sphere] wordmark accent)
  obsidian: '#0F172A',      // slate-900

  // Architectural Matte Surfaces (exact Web #edf1f5 & #f6f8fb)
  bg: '#EDF1F5',
  bgAuth: '#F6F8FB',
  surface: '#FFFFFF',
  surfaceAlt: '#F8FAFC',    // slate-50
  surfaceMuted: '#F1F5F9',  // slate-100

  // Typography
  ink: '#0F172A',           // slate-900
  inkSecondary: '#334155',  // slate-700
  muted: '#64748B',         // slate-500
  placeholder: '#94A3B8',   // slate-400

  // Borders
  border: '#E2E8F0',        // slate-200
  borderInput: '#CBD5E1',   // slate-300
  borderLight: '#F1F5F9',   // slate-100

  // Semantic Clinical Tones (exact Web badge-* tokens)
  success: '#047857',       // emerald-700
  successBg: '#ECFDF5',     // emerald-50
  successBorder: '#A7F3D0', // emerald-200

  warning: '#B45309',       // amber-700
  warningBg: '#FFFBEB',     // amber-50
  warningBorder: '#FDE68A', // amber-200

  danger: '#BE123C',        // rose-700
  dangerBg: '#FFF1F2',      // rose-50
  dangerBorder: '#FECDD3',  // rose-200

  info: '#0369A1',          // sky-700
  infoBg: '#F0F9FF',        // sky-50
  infoBorder: '#BAE6FD',    // sky-200

  purple: '#4338CA',        // indigo-700
  purpleBg: '#EEF2FF',      // indigo-50
  purpleBorder: '#C7D2FE',  // indigo-200
};

// Subtle matte elevation matching Web .shadow-surface & .shadow-elevated
export const SHADOW = {
  surface: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.09,
    shadowRadius: 16,
    elevation: 5,
  },
};
