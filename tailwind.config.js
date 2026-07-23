/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        pitch: {
          950: "#06170F", // deepest night pitch
          900: "#0A2418",
          800: "#0F3320",
          700: "#164A2E",
          600: "#1F6640",
        },
        chalk: "#F2F4EF",
        floodlight: "#FFD166",
        bib: {
          a: "#EF6461", // colete time A
          b: "#3FA7D6", // colete time B
        },
        turf: "#2E8B57",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
      backgroundImage: {
        "pitch-lines": "repeating-linear-gradient(90deg, rgba(242,244,239,0.035) 0px, rgba(242,244,239,0.035) 2px, transparent 2px, transparent 64px)",
      },
    },
  },
  plugins: [],
};
