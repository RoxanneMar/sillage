/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        creme: { DEFAULT: '#FBF7F1', 50: '#FDFBF7', 100: '#FBF7F1', 200: '#F4ECE0' },
        sable: { 100: '#F1E6D6', 200: '#E8D9C3', 300: '#D9C3A5', 400: '#C4A57E' },
        ambre: { 300: '#E2B67A', 400: '#D39B52', 500: '#B97F3A', 600: '#9A6528', 700: '#7A4E1E' },
        poudre: { 100: '#F8E8E4', 200: '#F0D3CC', 300: '#E4B5AB', 400: '#D4968A' },
        brun: { 400: '#8A6E5C', 500: '#6B5242', 600: '#4E3A2E', 700: '#3B2A20', 800: '#2B1E17' },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: { '4xl': '2rem' },
      boxShadow: {
        doux: '0 1px 2px rgba(59,42,32,0.04), 0 8px 24px -8px rgba(59,42,32,0.12)',
        flotte: '0 2px 4px rgba(59,42,32,0.05), 0 18px 40px -12px rgba(59,42,32,0.22)',
      },
      keyframes: {
        apparition: { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'none' } },
        volute: { '0%,100%': { transform: 'translateY(0) scale(1)', opacity: 0.55 }, '50%': { transform: 'translateY(-10px) scale(1.04)', opacity: 0.85 } },
      },
      animation: {
        apparition: 'apparition .7s cubic-bezier(.2,.7,.2,1) both',
        volute: 'volute 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
