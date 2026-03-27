/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["DM Sans", "system-ui", "sans-serif"],
        display: ["Outfit", "system-ui", "sans-serif"],
      },
      colors: {
        ink: {
          950: "#07080c",
          900: "#0c0e14",
          850: "#11141c",
          800: "#161a24",
          700: "#1e2433",
          600: "#2a3145",
          500: "#3d465e",
        },
        accent: {
          DEFAULT: "#5eead4",
          dim: "#2dd4bf",
          glow: "#99f6e4",
        },
        coral: "#fb7185",
        butter: "#fde68a",
      },
      boxShadow: {
        card: "0 0 0 1px rgba(255,255,255,0.06), 0 24px 48px -24px rgba(0,0,0,0.7)",
        glow: "0 0 40px -10px rgba(94,234,212,0.35)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to bottom, rgba(7,8,12,0.2), rgba(7,8,12,1)), radial-gradient(ellipse 80% 50% at 50% -20%, rgba(45,212,191,0.15), transparent)",
      },
    },
  },
  plugins: [],
};
