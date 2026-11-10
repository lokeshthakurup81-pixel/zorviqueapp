/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#06060b',
          900: '#0c0c14',
          850: '#11111a',
          800: '#171722',
          700: '#22222f',
          600: '#30303f',
          500: '#4b4b5c',
          400: '#8c8ca0',
          300: '#b4b4c4',
          200: '#d6d6e0',
          100: '#eeeef5',
        },
        neon: {
          purple: '#b26bff',
          'purple-soft': '#d4b0ff',
          blue: '#17c3ff',
          'blue-soft': '#8ae4ff',
        },
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'story-progress': {
          '0%': { width: '0%' },
          '100%': { width: '100%' },
        },
        'heart-pop': {
          '0%': { opacity: '0', transform: 'scale(0.4)' },
          '40%': { opacity: '1', transform: 'scale(1.15)' },
          '100%': { opacity: '0', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.4s ease-out both',
        'story-progress': 'story-progress 5s linear forwards',
        'heart-pop': 'heart-pop 0.8s ease-out both',
      },
    },
  },
  plugins: [],
};
