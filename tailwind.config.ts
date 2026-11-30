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
        mono: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      fontSize: {
        display: ["3.75rem", { lineHeight: "1.08", letterSpacing: "-0.035em", fontWeight: "600" }],
        h1: ["2.375rem", { lineHeight: "1.18", letterSpacing: "-0.03em", fontWeight: "600" }],
        h2: ["1.625rem", { lineHeight: "1.28", letterSpacing: "-0.02em", fontWeight: "600" }],
        h3: ["1.0625rem", { lineHeight: "1.45", letterSpacing: "-0.01em", fontWeight: "600" }],
        body: ["0.9375rem", { lineHeight: "1.65", fontWeight: "400" }],
        caption: ["0.8125rem", { lineHeight: "1.5", letterSpacing: "0.005em", fontWeight: "500" }],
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
          50: "#f5f3ff",
          100: "#ebe8ff",
          200: "#d8d1ff",
          300: "#bdb1ff",
          400: "#a391fb",
          500: "#8b78ed",
          600: "#715ed0",
          700: "#5849aa",
          800: "#433984",
          900: "#322d61",
          950: "#211f41",
        },
        blue: {
          50: "#ecf8ff",
          100: "#d9effc",
          200: "#b6def4",
          300: "#8ec6e7",
          400: "#6eaed8",
          500: "#568fb8",
          600: "#416f95",
          700: "#355777",
          800: "#2a435d",
          900: "#213247",
          950: "#151f31",
        },
        status: {
          success: "#10B981",
          warning: "#F59E0B",
          danger: "#EF4444",
        },
      },
      borderRadius: {
        sm: "0.375rem",
        md: "0.625rem",
        lg: "0.875rem",
        xl: "1.125rem",
        "2xl": "1.5rem",
      },
      boxShadow: {
        surface: "0 3px 8px rgba(3, 9, 20, 0.2), 0 12px 28px rgba(3, 9, 20, 0.18)",
        glass: "0 14px 34px rgba(3, 9, 20, 0.24), inset 0 1px 0 rgba(220, 230, 250, 0.06)",
        glow: "0 0 22px -10px rgba(156, 141, 240, 0.42), 0 0 18px -12px rgba(110, 174, 216, 0.4)",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(128deg, #8174dc 0%, #568fb8 100%)",
        "brand-gradient-hover": "linear-gradient(128deg, #9588ed 0%, #6eaed8 100%)",
        "radial-spotlight":
          "radial-gradient(720px circle at 50% -10%, rgba(115, 101, 193, 0.16), rgba(67, 116, 164, 0.07) 44%, transparent 74%)",
        "architectural-grid":
          "linear-gradient(to right, rgba(183, 199, 230, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(183, 199, 230, 0.035) 1px, transparent 1px)",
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
