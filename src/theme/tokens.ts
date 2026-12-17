import { Platform } from 'react-native';

export const Colors = {
  // Core DaVinci Palette (mirrors PMS-PORTAL-DAVINCI tailwind.config.ts & globals.css)
  ivory: '#FAF8F4',
  surface: '#FFFFFF',
  secondary: '#F3EFE7',
  mutedSurface: '#EFEAE0',

  ink: '#111110',
  stone: '#57534A',
  muted: '#7A7469',

  gold: '#C9A96E',
  goldLight: '#DFC38C',
  goldDark: '#9B7C44',
  goldTint: 'rgba(201, 169, 110, 0.14)',
  goldBorder: 'rgba(201, 169, 110, 0.35)',

  obsidian: '#141413',
  noir: '#090908',
  onDark: '#FAF8F4',
  onDarkMuted: 'rgba(250, 248, 244, 0.72)',

  border: '#E1DDD6',
  inputBorder: '#DDD8CE',
  divider: 'rgba(17, 17, 16, 0.10)',

  // Semantic Status Colors
  destructive: '#C82829',
  destructiveBg: '#FEF2F2',
  destructiveBorder: '#FECACA',

  success: '#15803D',
  successBg: '#ECFDF5',
  successBorder: '#A7F3D0',

  warning: '#B45309',
  warningBg: '#FFFBEB',
  warningBorder: '#FDE68A',

  info: '#0F766E',
  infoBg: '#F0FDFA',
  infoBorder: '#99F6E4',
} as const;

export const Fonts = {
  heading: 'Oswald_500Medium',
  headingBold: 'Oswald_600SemiBold',
  body: 'Jost_400Regular',
  bodyMedium: 'Jost_500Medium',
  bodySemiBold: 'Jost_600SemiBold',
  bodyBold: 'Jost_700Bold',
} as const;

export const Typography = {
  display: {
    fontFamily: Fonts.heading,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: 1.2,
  },
  h1: {
    fontFamily: Fonts.heading,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: 1.0,
  },
  h2: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: 0.8,
  },
  h3: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: 0,
  },
  body: {
    fontFamily: Fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyMedium: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 15,
    lineHeight: 22,
  },
  bodySmall: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  caption: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
  },
  label: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 1.2,
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const Radii = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  pill: 999,
} as const;

export const Shadows = {
  card: Platform.select({
    ios: {
      shadowColor: '#111110',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
    },
    default: {},
  }),
  elevated: Platform.select({
    ios: {
      shadowColor: '#111110',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.10,
      shadowRadius: 16,
    },
    android: {
      elevation: 5,
    },
    default: {},
  }),
} as const;

export interface StatusStyle {
  label: string;
  text: string;
  bg: string;
  border: string;
}

export const StatusStyles: Record<string, StatusStyle> = {
  // Appointment statuses (exact backend enum)
  SCHEDULED: {
    label: 'Scheduled',
    text: Colors.goldDark,
    bg: Colors.goldTint,
    border: Colors.goldBorder,
  },
  CONFIRMED: {
    label: 'Confirmed',
    text: Colors.info,
    bg: Colors.infoBg,
    border: Colors.infoBorder,
  },
  CHECKED_IN: {
    label: 'Checked In',
    text: Colors.info,
    bg: Colors.infoBg,
    border: Colors.infoBorder,
  },
  IN_CONSULTATION: {
    label: 'In Consultation',
    text: Colors.warning,
    bg: Colors.warningBg,
    border: Colors.warningBorder,
  },
  COMPLETED: {
    label: 'Completed',
    text: Colors.success,
    bg: Colors.successBg,
    border: Colors.successBorder,
  },
  CANCELLED: {
    label: 'Cancelled',
    text: Colors.destructive,
    bg: Colors.destructiveBg,
    border: Colors.destructiveBorder,
  },
  NO_SHOW: {
    label: 'No Show',
    text: Colors.stone,
    bg: Colors.secondary,
    border: Colors.border,
  },

  // Invoice statuses (exact backend enum)
  DRAFT: {
    label: 'Draft',
    text: Colors.stone,
    bg: Colors.secondary,
    border: Colors.border,
  },
  ISSUED: {
    label: 'Issued',
    text: Colors.warning,
    bg: Colors.warningBg,
    border: Colors.warningBorder,
  },
  PARTIALLY_PAID: {
    label: 'Partially Paid',
    text: Colors.goldDark,
    bg: Colors.goldTint,
    border: Colors.goldBorder,
  },
  PAID: {
    label: 'Paid',
    text: Colors.success,
    bg: Colors.successBg,
    border: Colors.successBorder,
  },
  OVERDUE: {
    label: 'Overdue',
    text: Colors.destructive,
    bg: Colors.destructiveBg,
    border: Colors.destructiveBorder,
  },
  VOID: {
    label: 'Void',
    text: Colors.stone,
    bg: Colors.secondary,
    border: Colors.border,
  },
  REFUNDED: {
    label: 'Refunded',
    text: Colors.info,
    bg: Colors.infoBg,
    border: Colors.infoBorder,
  },

  // Treatment Plan & Item statuses
  PROPOSED: {
    label: 'Proposed',
    text: Colors.goldDark,
    bg: Colors.goldTint,
    border: Colors.goldBorder,
  },
  APPROVED: {
    label: 'Approved',
    text: Colors.info,
    bg: Colors.infoBg,
    border: Colors.infoBorder,
  },
  PLANNED: {
    label: 'Planned',
    text: Colors.stone,
    bg: Colors.secondary,
    border: Colors.border,
  },
  IN_PROGRESS: {
    label: 'In Progress',
    text: Colors.warning,
    bg: Colors.warningBg,
    border: Colors.warningBorder,
  },
  ACTIVE: {
    label: 'Active',
    text: Colors.success,
    bg: Colors.successBg,
    border: Colors.successBorder,
  },
};
