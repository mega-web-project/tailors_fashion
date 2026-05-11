/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        luxury: {
          50: '#fdf8f2',
          100: '#f9ebd7',
          200: '#f0d0a8',
          300: '#e5b06b',
          400: '#d38d35',
          500: '#b96e1f',
          600: '#94561a',
          700: '#714115',
          800: '#4c2d10',
          900: '#2b1a0a',
        },
        ink: {
          50: '#f6f6f7',
          100: '#e6e6ea',
          200: '#c7c7d1',
          300: '#a2a2b2',
          400: '#79798f',
          500: '#55556d',
          600: '#3f3f55',
          700: '#2c2c3f',
          800: '#1d1d2c',
          900: '#12121c',
        },
      },
    },
  },
  plugins: [],
};
