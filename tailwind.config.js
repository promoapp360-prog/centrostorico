/** @type {import('tailwindcss').Config} */
export default {
  content: ["./client/index.html", "./client/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: { DEFAULT: "#F4F2EC", deep: "#E7E4DA", soft: "#FAF9F5" },
        brown: { DEFAULT: "#2E2824", coffee: "#6E4A36", soft: "#6A6058" },
        sage: { DEFAULT: "#8CA995", deep: "#4A6856", soft: "#D3E1D6" },
        rose: "#B98F7E",
        forest: "#2C3A30",
        amber: "#EBC08A",
        oak: "#906750",
        copper: "#A15D3E",
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ["Karla", "system-ui", "sans-serif"],
        script: ['"Great Vibes"', "cursive"],
      },
    },
  },
  plugins: [],
};
