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
        sans: ["var(--font-geist-sans)", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-geist-sans)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        display: ["3.5rem", { lineHeight: "1.06", letterSpacing: "-0.035em", fontWeight: "600" }],
        h1: ["2.25rem", { lineHeight: "1.15", letterSpacing: "-0.025em", fontWeight: "600" }],
        h2: ["1.5rem", { lineHeight: "1.25", letterSpacing: "-0.02em", fontWeight: "600" }],
        h3: ["1.0625rem", { lineHeight: "1.4", letterSpacing: "-0.01em", fontWeight: "500" }],
        body: ["0.9375rem", { lineHeight: "1.6", fontWeight: "400" }],
        caption: ["0.8125rem", { lineHeight: "1.45", fontWeight: "400" }],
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
          violet: "var(--accent-primary)",
          blue: "var(--accent-secondary)",
          primary: "var(--accent-primary)",
          secondary: "var(--accent-secondary)",
        },
        status: {
          success: "#0284C7",
          warning: "#1D4ED8",
          danger: "#DC2626",
        },
      },
      borderRadius: {
        sm: "0.375rem",
        md: "0.5rem",
        lg: "0.75rem",
        xl: "1rem",
        "2xl": "1.25rem",
      },
      boxShadow: {
        surface: "0 1px 3px rgba(15, 43, 102, 0.08), 0 10px 28px rgba(15, 43, 102, 0.07)",
        glass: "0 18px 44px rgba(15, 43, 102, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
        glow: "0 4px 16px rgba(29, 78, 216, 0.22)",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #1D4ED8 0%, #3B82F6 55%, #60A5FA 100%)",
        "brand-gradient-hover": "linear-gradient(135deg, #1E40AF 0%, #2563EB 60%, #3B82F6 100%)",
        "blue-white-gradient": "linear-gradient(180deg, #F4F8FF 0%, #FFFFFF 55%, #EAF2FF 100%)",
        "architectural-grid":
          "linear-gradient(to right, rgba(29, 78, 216, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(29, 78, 216, 0.06) 1px, transparent 1px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s cubic-bezier(0.22, 1, 0.36, 1)",
        "accordion-up": "accordion-up 0.2s cubic-bezier(0.22, 1, 0.36, 1)",
        shimmer: "shimmer 1.6s cubic-bezier(0.22, 1, 0.36, 1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
