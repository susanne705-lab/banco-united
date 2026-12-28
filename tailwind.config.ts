import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#101828",
        electric: { DEFAULT: "#3563F5", 50: "#EEF2FE", 100: "#DCE5FD", 600: "#2B51CC", 700: "#21409F" },
        violet: { DEFAULT: "#7657E8", 50: "#F1EEFD" },
        ink: "#172033",
        mist: "#F5F7FA"
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "Plus Jakarta Sans", "system-ui", "sans-serif"]
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,.06), 0 8px 24px -12px rgba(16,24,40,.12)",
        glow: "0 20px 60px -20px rgba(53,99,245,.45)"
      },
      keyframes: {
        "fade-up": { "0%": { opacity: "0", transform: "translateY(8px)" }, "100%": { opacity: "1", transform: "translateY(0)" } }
      },
      animation: { "fade-up": "fade-up .5s ease-out both" }
    }
  },
  plugins: []
};
export default config;
