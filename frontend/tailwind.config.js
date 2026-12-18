/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        maroon: {
          50: '#fbf2f3',
          100: '#f6dfe1',
          200: '#eebfc3',
          300: '#e2949b',
          400: '#d2626d',
          500: '#bd3d4a',
          600: '#a02a37',
          700: '#85212d',
          800: '#6e1e29',
          900: '#5b0e14',
          950: '#36080c',
        },
        gold: {
          50: '#fdf9ef',
          100: '#faf1d9',
          200: '#f3e1b2',
          300: '#e9ca81',
          400: '#ddaf4f',
          500: '#d39a32',
          600: '#c8a45c',
          700: '#a67c2b',
          800: '#875f28',
          900: '#6f4e25',
        },
        cream: '#fbf6ec',
        charcoal: '#1c1a17',
        ink: '#2a2723',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(28, 26, 23, 0.25)',
        gold: '0 10px 30px -10px rgba(200, 164, 92, 0.5)',
      },
      backgroundImage: {
        'hero-grain':
          'radial-gradient(circle at 20% 20%, rgba(200,164,92,0.12), transparent 40%), radial-gradient(circle at 80% 0%, rgba(91,14,20,0.55), transparent 55%)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s ease-out both',
        shimmer: 'shimmer 1.4s linear infinite',
      },
    },
  },
  plugins: [],
};
