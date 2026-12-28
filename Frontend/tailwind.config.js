/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      maxWidth: { shop: '1280px' },
      fontFamily: {
        sans: ['Figtree Variable', 'system-ui', 'sans-serif'],
        display: ['Bricolage Grotesque Variable', 'Figtree Variable', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#EEF6F1', 100: '#D7EADF', 200: '#AFD5C0', 600: '#14704F',
          700: '#0E5A40', 800: '#0B4733', 900: '#083528',
        },
        marigold: '#F5B83D',
        clay: '#B93D24',
        ink: '#17211C',
        muted: '#56635B',
        line: '#E0E7E2',
        mist: '#F4F7F4',
      },
    },
  },
  plugins: [],
}
