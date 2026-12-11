/** @type {import('tailwindcss').Config} */
export default {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        campo: {
          900: '#14291c',
          700: '#1f4d2e',
          600: '#2d6a40',
          100: '#e7f1ea',
        },
        ardosia: {
          50: '#f4f6f5',
          200: '#d6dbd8',
          500: '#5f6b64',
          700: '#2f3834',
        },
        ambar: {
          500: '#c98a2b',
          600: '#a86f1d',
        },
        madeira: {
          500: '#8b5e34',
        },
      },
    },
  },
  plugins: [],
};
