/** @type {import('tailwindcss').Config} */
export default {
  content: ["./client/index.html", "./client/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: { DEFAULT: "#F4F2EC", deep: "#E7E4DA", soft: "#FAF9F5" },
        brown: { DEFAULT: "#2E2824", coffee: "#6E4A36", soft: "#6A6058" },
        sage: { DEFAULT: "#A9C2B0", deep: "#557462", soft: "#DCE8DF" },
        rose: "#B98F7E",
        forest: "#2C3A30",
        amber: "#EBC08A",
        oak: "#906750",
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ["Lato", "system-ui", "sans-serif"],
        script: ['"Great Vibes"', "cursive"],
      },
    },
  },
  plugins: [],
};
