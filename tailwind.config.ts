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
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: "var(--card)",
        cardForeground: "var(--card-foreground)",
        popover: "var(--popover)",
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        
        // Futuristic color systems (Cyberpunk/Neon HSL)
        primary: {
          DEFAULT: "var(--primary)",
          glow: "var(--primary-glow)",
        },
        cyberCyan: {
          DEFAULT: "#00F0FF",
          dark: "#00B8D9",
          glow: "rgba(0, 240, 255, 0.4)",
        },
        cyberPurple: {
          DEFAULT: "#BD00FF",
          dark: "#8E00C7",
          glow: "rgba(189, 0, 255, 0.4)",
        },
        neonGreen: {
          DEFAULT: "#39FF14",
          dark: "#22C55E",
          glow: "rgba(57, 255, 20, 0.4)",
        },
        neonRed: {
          DEFAULT: "#FF3131",
          dark: "#EF4444",
          glow: "rgba(255, 49, 49, 0.4)",
        },
        neonOrange: {
          DEFAULT: "#FF9000",
          dark: "#F97316",
          glow: "rgba(255, 144, 0, 0.4)",
        },
      },
      fontFamily: {
        sans: ["var(--font-outfit)", "Inter", "sans-serif"],
        mono: ["var(--font-space-mono)", "monospace"],
      },
      animation: {
        "shimmer": "shimmer 2s linear infinite",
        "pulse-glow": "pulseGlow 2s ease-in-out infinite",
        "border-glow": "borderGlow 4s linear infinite",
      },
      keyframes: {
        shimmer: {
          "100%": {
            transform: "translateX(100%)",
          },
        },
        pulseGlow: {
          "0%, 100%": {
            opacity: "0.4",
            transform: "scale(1)",
          },
          "50%": {
            opacity: "0.8",
            transform: "scale(1.05)",
          },
        },
        borderGlow: {
          "0%, 100%": {
            borderColor: "rgba(0, 240, 255, 0.4)",
            boxShadow: "0 0 10px rgba(0, 240, 255, 0.2)",
          },
          "50%": {
            borderColor: "rgba(189, 0, 255, 0.6)",
            boxShadow: "0 0 20px rgba(189, 0, 255, 0.4)",
          },
        },
      },
      backgroundImage: {
        "grid-pattern": "linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)",
        "grid-pattern-dark": "linear-gradient(to right, rgba(0,240,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,240,255,0.03) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};
export default config;
