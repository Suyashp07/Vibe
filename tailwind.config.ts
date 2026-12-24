import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: 'class',
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // /newfrontend design system tokens (via CSS variables)
        page: "var(--vibe-page)",
        "brand-surface": "var(--vibe-brand-surface)",
        "soft-circle": "var(--vibe-soft-circle)",
        violet: {
          DEFAULT: "var(--vibe-violet)",
          hover: "var(--vibe-violet-hover)",
        },
        pink: "var(--vibe-pink)",
        card: "var(--vibe-card)",
        // Existing semantic aliases mapped to CSS variables
        vibe: {
          electric: '#08B9F5',
          royal: '#075CE5',
          cyan: '#00D5E8',
          navy: '#0B1B3A',
          darkNavy: '#081426',
          surfaceNavy: '#0D1D35',
        },
        brand: {
          DEFAULT: "var(--brand)",
          mid: "var(--brand-mid)",
          deep: "var(--brand-deep)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          dark: "var(--accent-dark)",
          light: "var(--accent-light)",
        },
        gold: {
          DEFAULT: "var(--vibe-gold)",
          light: "var(--gold-light)",
        },
        ink: {
          DEFAULT: "var(--vibe-ink)",
          hover: "var(--vibe-ink-hover)",
          secondary: "var(--vibe-ink-secondary)",
          muted: "var(--ink-muted)",
        },
        surface: {
          DEFAULT: "var(--surface)",
          2: "var(--surface-2)",
          3: "var(--surface-3)",
        },
        border: {
          DEFAULT: "var(--border)",
          strong: "var(--border-strong)",
        },
        success: {
          DEFAULT: "var(--success)",
          bg: "var(--success-bg)",
        },
        warning: {
          DEFAULT: "var(--warning)",
          bg: "var(--warning-bg)",
        },
      },
      fontFamily: {
        brand: ["var(--font-unbounded)", "Unbounded", "system-ui", "sans-serif"],
        display: ["var(--font-unbounded)", "Unbounded", "system-ui", "sans-serif"],
        heading: ["var(--font-unbounded)", "Unbounded", "system-ui", "sans-serif"],
        logo: ["var(--font-unbounded)", "Unbounded", "system-ui", "sans-serif"],
        tagline: ["var(--font-figtree)", "Figtree", "system-ui", "sans-serif"],
        sans: ["var(--font-figtree)", "Figtree", "system-ui", "sans-serif"],
      },
      borderRadius: {
        btn: "9999px",
        input: "16px",
        card: "28px",
        "card-lg": "32px",
        "card-sm": "24px",
        sticker: "14px",
        sheet: "28px",
      },
      boxShadow: {
        card: "var(--vibe-shadow-card)",
        hero: "var(--vibe-shadow-hero)",
        sticker: "var(--vibe-shadow-sticker)",
        sheet: "var(--vibe-shadow-sheet)",
        toast: "var(--vibe-shadow-toast)",
        "btn-primary": "var(--vibe-shadow-btn-primary)",
        "btn-violet": "var(--vibe-shadow-btn-violet)",
        "btn-white": "var(--vibe-shadow-btn-white)",
        "nav-pill": "var(--vibe-shadow-nav-pill)",
        "bottom-nav": "var(--vibe-shadow-bottom-nav)",
        "reels-nav": "var(--vibe-shadow-reels-nav)",
        elevated: "var(--vibe-shadow-sheet)",
        hover: "var(--vibe-shadow-hero)",
      },
    },
  },
  plugins: [],
};
export default config;
