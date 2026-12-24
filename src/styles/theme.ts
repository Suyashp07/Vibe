/**
 * Vibe Design System Tokens — extracted from /newfrontend.
 * Single source of truth for colours, fonts, type scale, spacing, radius, shadows, and motion.
 */

export const vibeTheme = {
  colors: {
    page: "#F5F1FA",
    brandSurface: "#D9C6EE",
    softCircle: "#E9DEF6",
    ink: "#24113F",
    inkHover: "#341A59",
    inkSecondary: "#5E4B7A",
    violet: "#6B3FA0",
    violetHover: "#5A328B",
    gold: "#F2C467",
    pink: "#F6C3D2",
    card: "#FFFFFF",
    // Event page theme accents
    midnight: {
      page: "#190C2B",
      card: "#24113F",
      softPanel: "#311855",
      border: "#432370",
      rsvpPanel: "#2D154E",
    },
    blush: {
      page: "#FBF1F5",
      softPanel: "#FDE7EF",
      border: "#F6C3D2",
    },
    goldTheme: {
      page: "#FBF6EA",
      softPanel: "#F9EBC8",
      border: "#F2C467",
    },
    // Semantic
    success: "#10B981",
    error: "#F6C3D2",
    info: "#E9DEF6",
  },
  fonts: {
    display: 'var(--font-unbounded), "Unbounded", system-ui, sans-serif',
    sans: 'var(--font-figtree), "Figtree", system-ui, sans-serif',
  },
  typeScale: {
    xs: { size: "0.75rem", lineHeight: "1rem" },
    sm: { size: "0.875rem", lineHeight: "1.25rem" },
    base: { size: "1rem", lineHeight: "1.5rem" },
    lg: { size: "1.125rem", lineHeight: "1.625rem" },
    xl: { size: "1.25rem", lineHeight: "1.75rem" },
    "2xl": { size: "1.5rem", lineHeight: "2rem" },
    "3xl": { size: "1.875rem", lineHeight: "2.25rem" },
    "4xl": { size: "2.25rem", lineHeight: "2.5rem" },
  },
  spacing: {
    navHeight: "64px",
    bottomNavHeight: "66px",
    containerMax: "1280px",
    contentMax: "1120px",
    pageX: "1.5rem",
    sectionGap: "1.5rem",
  },
  radius: {
    sticker: "14px",
    input: "16px",
    cardSm: "24px",
    card: "28px",
    cardLg: "32px",
    sheet: "28px",
    pill: "9999px",
  },
  shadows: {
    card: "0 10px 28px rgba(36, 17, 63, 0.06)",
    hero: "0 14px 34px rgba(36, 17, 63, 0.1)",
    sticker: "0 8px 22px rgba(36, 17, 63, 0.12)",
    paper: "0 8px 24px rgba(36, 17, 63, 0.06)",
    lavender: "0 10px 28px rgba(36, 17, 63, 0.07)",
    gold: "0 10px 28px rgba(36, 17, 63, 0.07)",
    sheet: "0 24px 60px rgba(36, 17, 63, 0.22)",
    toast: "0 12px 32px rgba(36, 17, 63, 0.2)",
    primaryBtn: "0 6px 18px rgba(36, 17, 63, 0.16)",
    violetBtn: "0 6px 18px rgba(107, 63, 160, 0.24)",
    whiteBtn: "0 4px 14px rgba(36, 17, 63, 0.06)",
    navPill: "0 2px 10px rgba(36, 17, 63, 0.05)",
    bottomNav: "0 -6px 24px rgba(36, 17, 63, 0.06)",
    reelsNav: "0 12px 28px rgba(36, 17, 63, 0.45)",
    focusRing: "0 0 0 3px #F5F1FA, 0 0 0 5px #6B3FA0",
  },
  motion: {
    fastMs: 150,
    normalMs: 200,
    slowMs: 300,
    confettiMs: 380,
    bearFrameMs: 180,
    easingStandard: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
} as const;

export type VibeTheme = typeof vibeTheme;
