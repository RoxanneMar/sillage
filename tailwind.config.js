/** @type {import('tailwindcss').Config} */
// Charte Accord Perdu : Lime Moss #72B01D, Rosy Copper #D5573B, Almond Silk #E6CCBE, Mauve Shadow #6D435A, noir et blanc.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        noir: '#141012',
        blanc: '#FFFFFF',
        lin: { DEFAULT: '#FBF6F2', 50: '#FFFDFB', 100: '#FBF6F2', 200: '#F5EAE3' },
        amande: { 100: '#F4E8E0', 200: '#EEDCD1', 300: '#E6CCBE', 400: '#CDAA97' },
        cuivre: { 100: '#FBE7E1', 300: '#EE9D88', 400: '#E07357', 500: '#D5573B', 600: '#B8452C', 700: '#963622' },
        mousse: { 100: '#EEF6E2', 200: '#D7EAB9', 300: '#A6CF67', 400: '#72B01D', 500: '#609617', 600: '#4C7712', 700: '#3B5C0E' },
        mauve: { 50: '#F7F1F4', 100: '#EEE3E9', 200: '#DCC7D2', 300: '#B996A9', 400: '#8B6678', 500: '#6D435A', 600: '#5A364A', 700: '#472A3B', 800: '#331E2A', 900: '#22131C' },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        script: ['"La Belle Aurore"', '"Segoe Script"', 'cursive'],
      },
      borderRadius: { '4xl': '2rem' },
      boxShadow: {
        doux: '0 1px 2px rgba(51,30,42,0.05), 0 8px 24px -8px rgba(51,30,42,0.14)',
        flotte: '0 2px 4px rgba(51,30,42,0.06), 0 18px 40px -12px rgba(51,30,42,0.25)',
      },
      keyframes: {
        apparition: { '0%': { opacity: 0.001, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'none' } },
        volute: { '0%,100%': { transform: 'translateY(0) scale(1)', opacity: 0.55 }, '50%': { transform: 'translateY(-10px) scale(1.04)', opacity: 0.85 } },
        trace: { '0%': { strokeDashoffset: 400 }, '100%': { strokeDashoffset: 0 } },
      },
      animation: {
        apparition: 'apparition .7s cubic-bezier(.2,.7,.2,1) both',
        volute: 'volute 7s ease-in-out infinite',
        trace: 'trace 2.4s ease-out both',
      },
    },
  },
  plugins: [],
};
