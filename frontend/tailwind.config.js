/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: '#1D7AFC',
        secondary: '#0EA5E9',
        success: '#10B981',
        accent: '#F59E0B',
        error: '#EF4444',
        surface: '#FFFFFF',
        canvas: '#F4F7FA',
        muted: '#64748B',
        dark: '#0F172A',
        brand: {
          cream: '#FEFBF5',
          sand: '#E8DFCE',
          ink: '#614526',
          lime: '#DFE667',
          apricot: '#F6CB92',
          sky: '#8BEFF8',
        },
      },
    },
  },
  plugins: [],
};
