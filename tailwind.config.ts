import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        guardian: {
          bg: "#0d0d0d",
          surface: "#1a1a1a",
          card: "#242424",
          border: "#333333",
          accent: "#4f9cf7",
          green: "#34d399",
          yellow: "#fbbf24",
          red: "#f87171",
          text: "#e5e5e5",
          muted: "#888888",
        },
      },
    },
  },
  plugins: [],
};

export default config;
