/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef8f6',
          100: '#d4eee9',
          500: '#0f9d8a',
          600: '#0b7f70',
          700: '#09665a',
        },
      },
    },
  },
  plugins: [],
};
