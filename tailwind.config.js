/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        sky: {
          light: '#E0F7FA',
          DEFAULT: '#03A9F4',
          dark: '#0288D1',
        },
        ocean: {
          DEFAULT: '#0277BD',
        },
      },
      boxShadow: {
        soft: '0 2px 8px rgba(0,0,0,0.1)',
      },
    },
  },
  plugins: [],
}
