import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        display: ["3.5rem", { lineHeight: "1.1", letterSpacing: "-0.03em", fontWeight: "700" }],
        h1: ["2.25rem", { lineHeight: "1.2", letterSpacing: "-0.025em", fontWeight: "700" }],
        h2: ["1.5rem", { lineHeight: "1.3", letterSpacing: "-0.02em", fontWeight: "600" }],
        h3: ["1.125rem", { lineHeight: "1.4", letterSpacing: "-0.01em", fontWeight: "600" }],
        body: ["0.9375rem", { lineHeight: "1.6", fontWeight: "400" }],
        caption: ["0.75rem", { lineHeight: "1.5", letterSpacing: "0.01em", fontWeight: "500" }],
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        surface: {
          DEFAULT: "var(--surface)",
          elevated: "var(--surface-elevated)",
        },
        border: {
          DEFAULT: "var(--border)",
          strong: "var(--border-strong)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          violet: "var(--accent-violet)",
          blue: "var(--accent-blue)",
        },
        purple: {
          50: "#f5fae9",
          100: "#e7f4ce",
          200: "#d6efa5",
          300: "#c5ee70",
          400: "#b2da63",
          500: "#91bd50",
          600: "#739a42",
          700: "#5b7838",
          800: "#435b31",
          900: "#303f29",
          950: "#1b251c",
        },
        blue: {
          50: "#effaf6",
          100: "#dcf4ec",
          200: "#c0eadd",
          300: "#9bdcc8",
          400: "#77cdb5",
          500: "#5db49a",
          600: "#438f78",
          700: "#346e5f",
          800: "#285449",
          900: "#1e3d36",
          950: "#112722",
        },
        status: {
          success: "#10B981",
          warning: "#F59E0B",
          danger: "#EF4444",
        },
      },
      borderRadius: {
        sm: "0.5rem",
        md: "0.75rem",
        lg: "1rem",
        xl: "1.25rem",
      },
      boxShadow: {
        surface: "0 2px 6px rgba(0, 0, 0, 0.16), 0 14px 36px rgba(0, 0, 0, 0.18)",
        glass: "0 12px 36px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
        glow: "0 0 26px -8px rgba(197, 238, 112, 0.42), 0 0 16px -8px rgba(119, 205, 181, 0.28)",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(128deg, #c5ee70 0%, #77cdb5 100%)",
        "brand-gradient-hover": "linear-gradient(128deg, #d5f48b 0%, #8bdcc5 100%)",
        "radial-spotlight":
          "radial-gradient(720px circle at 50% -10%, rgba(119, 205, 181, 0.1), rgba(197, 238, 112, 0.035) 42%, transparent 72%)",
        "architectural-grid":
          "linear-gradient(to right, rgba(219, 233, 209, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(219, 233, 209, 0.035) 1px, transparent 1px)",
      },
      keyframes: {
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        shimmer: "shimmer 1.8s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
