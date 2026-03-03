/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['DM Sans', 'system-ui', 'sans-serif'] },
      colors: {
        primary: { 50: '#e6f7f4', 100: '#b3e7de', 200: '#80d7c8', 300: '#4dc7b2', 400: '#1ab79c', 500: '#00a884', 600: '#008f72', 700: '#00755e', 800: '#005c4a', 900: '#004336' },
        surface: { light: '#f8fafb', dark: '#0f1419' },
      },
      boxShadow: {
        card: '0 2px 12px rgba(0,0,0,0.06)',
        'card-dark': '0 2px 12px rgba(0,0,0,0.3)',
      },
    },
  },
  plugins: [],
};
