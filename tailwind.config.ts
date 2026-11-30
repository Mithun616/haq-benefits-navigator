import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#FFFFFF",
        foreground: "#0F172A",
        surface: {
          DEFAULT: "#FFFFFF",
          muted: "#F8FAFC",
          subtle: "#F1F5F9",
          border: "#E2E8F0",
          "border-hover": "#CBD5E1",
        },
        civic: {
          navy: {
            DEFAULT: "#0F294A",
            dark: "#0A1C33",
            light: "#1E3A8A",
            hover: "#133560",
          },
          charcoal: "#1E293B",
          muted: "#64748B",
          teal: {
            50: "#F0FDFA",
            100: "#CCFBF1",
            200: "#99F6E4",
            500: "#14B8A6",
            600: "#0D9488",
            700: "#0F766E",
          },
          emerald: {
            50: "#ECFDF5",
            100: "#D1FAE5",
            200: "#A7F3D0",
            500: "#10B981",
            600: "#059669",
            700: "#047857",
          },
          blue: {
            50: "#EFF6FF",
            100: "#DBEAFE",
            500: "#3B82F6",
            600: "#2563EB",
            700: "#1D4ED8",
          },
          amber: {
            50: "#FFFBEB",
            100: "#FEF3C7",
            200: "#FDE68A",
            500: "#F59E0B",
            600: "#D97706",
            700: "#B45309",
          },
        },
      },
      fontFamily: {
        sans: [
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "'Segoe UI'",
          "Roboto",
          "'Inter'",
          "'Noto Sans'",
          "'Noto Sans Devanagari'",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.04)",
        "card-hover": "0 10px 25px -5px rgba(15, 41, 74, 0.08), 0 8px 10px -6px rgba(15, 41, 74, 0.03)",
        "mic": "0 10px 25px -3px rgba(15, 41, 74, 0.18), 0 4px 6px -4px rgba(15, 41, 74, 0.1)",
        "mic-listening": "0 0 0 8px rgba(13, 148, 136, 0.16), 0 12px 28px rgba(13, 148, 136, 0.28)",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
