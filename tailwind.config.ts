import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: {
          light: "#FAFAFA",
          dark: "#09090B",
        },
        card: {
          light: "#FFFFFF",
          dark: "#121215",
        },
        border: {
          light: "#E4E4E7",
          dark: "#27272A",
        },
        huntly: {
          emerald: {
            DEFAULT: "#10B981",
            dark: "#059669",
            light: "#34D399",
            glow: "rgba(16, 185, 129, 0.15)",
          },
          indigo: {
            DEFAULT: "#6366F1",
            dark: "#4F46E5",
            light: "#818CF8",
            glow: "rgba(99, 102, 241, 0.15)",
          },
          amber: {
            DEFAULT: "#D97706",
            light: "#FBBF24",
            glow: "rgba(217, 119, 6, 0.15)",
          },
        },
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "monospace"],
      },
      animation: {
        "pulse-subtle": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "radar-sweep": "radarSweep 4s linear infinite",
      },
      keyframes: {
        radarSweep: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
