import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./data/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#08090B",
        surface: "#141519",
        "surface-2": "#1B1D22",
        line: "#25272D",
        muted: "#8B8E97",
        "muted-2": "#5C5F68",
        accent: "#E8E9EC",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        serif: ["var(--font-serif)"],
        display: ["var(--font-display)"],
        mono: ["var(--font-mono)"],
      },
      maxWidth: {
        shell: "1600px",
      },
      transitionTimingFunction: {
        expo: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      letterSpacing: {
        tightest: "-0.065em",
      },
      keyframes: {
        "slow-zoom": {
          "0%": { transform: "scale(1.02) translate3d(0,0,0)" },
          "100%": { transform: "scale(1.14) translate3d(-1.2%,-1%,0)" },
        },
        "soft-float": {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        "line-grow": {
          "0%": { transform: "scaleY(0)" },
          "100%": { transform: "scaleY(1)" },
        },
        shimmer: {
          "0%": { opacity: "0.25" },
          "50%": { opacity: "0.6" },
          "100%": { opacity: "0.25" },
        },
      },
      animation: {
        "slow-zoom": "slow-zoom 18s ease-out forwards",
        "soft-float": "soft-float 6s ease-in-out infinite",
        "line-grow": "line-grow 1.2s cubic-bezier(0.16,1,0.3,1) forwards",
        shimmer: "shimmer 2.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
