/** @type {import('tailwindcss').Config} */
export default {
  content: ["./client/index.html", "./client/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: { DEFAULT: "#F6EEDD", deep: "#EDE2C8", soft: "#FBF7EC" },
        brown: { DEFAULT: "#4A2712", coffee: "#6B3A1E", soft: "#8A5A3C" },
        sage: { DEFAULT: "#B9BFA0", deep: "#7F8866", soft: "#DDE0CB" },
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
