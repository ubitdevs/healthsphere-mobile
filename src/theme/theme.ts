// Modern Mobile Design Tokens (Material 3 + Apple Health Clinical Standard)
export const COLORS = {
  // Brand Emerald-Teal
  primary: '#0F766E',
  primaryDark: '#0A4F4A',
  primarySoft: '#E6F4F1',    // Material 3 active capsule & soft tint
  primaryLight: '#CCFBF1',
  accent: '#0D9488',

  // Alabaster & Pure White Surfaces (No harsh borders — soft elevation)
  bg: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceInput: '#EEF2F6',   // Modern filled mobile input surface
  surfaceSubtle: '#F8FAFC',
  divider: '#EEF2F6',

  // Typography Hierarchy
  ink: '#0F172A',
  inkSecondary: '#334155',
  muted: '#64748B',
  placeholder: '#94A3B8',

  // Semantic Clinical Tints (Apple Health inspired)
  emerald: '#059669',
  emeraldBg: '#ECFDF5',
  rose: '#E11D48',
  roseBg: '#FFF1F2',
  amber: '#D97706',
  amberBg: '#FFFBEB',
  sky: '#0284C7',
  skyBg: '#F0F9FF',
  indigo: '#4F46E5',
  indigoBg: '#EEF2FF',
};

export const SHADOW = {
  soft: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  floating: {
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 6,
  },
};
