/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: '#FAA75B',
        primaryHover: '#F2923E',
        secondary: '#363E47',
        success: '#10B981',
        accent: '#DD6F2E',
        error: '#EF4444',
        surface: '#FFFFFF',
        canvas: '#FAFAFB',
        backdrop: '#F8F8F7',
        ink: '#181614',
        muted: '#646561',
        dark: '#181614',
        peach: {
          50: '#FDF1E4',
          100: '#FCEAD7',
          200: '#FAD8B5',
          400: '#FAA75B',
          500: '#F2923E',
          600: '#DD6F2E',
        },
        brand: {
          cream: '#FEFBF5',
          sand: '#E8DFCE',
          ink: '#614526',
          lime: '#DFE667',
          apricot: '#F6CB92',
          sky: '#8BEFF8',
        },
      },
      boxShadow: {
        card: '0 10px 30px rgba(24, 22, 20, 0.05)',
        'card-hover': '0 16px 40px rgba(24, 22, 20, 0.09)',
        'apricot-float': '0 10px 24px rgba(250, 167, 91, 0.34)',
        'slate-float': '0 10px 24px rgba(54, 62, 71, 0.32)',
      },
    },
  },
  plugins: [],
};
