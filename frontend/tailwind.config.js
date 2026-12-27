/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // LivSync Reference Palette (Coral #FF385C + Blue #008CFF + Clean White)
        primary: '#FF385C',
        primaryHover: '#E00B41',
        primarySoft: '#FFF1F3',
        secondary: '#008CFF',
        secondaryHover: '#065AF3',
        secondarySoft: '#EBF5FF',
        cream: '#FFFFFF',
        terracotta: '#FF385C',
        canvas: '#F8FAFC',
        surface: '#FFFFFF',
        backdrop: '#F7F7F7',
        ink: '#222222',
        inkBody: '#3F3F3F',
        muted: '#6A6A6A',
        hairline: '#EBEBEB',
        hairlineStrong: '#DDDDDD',
        dark: '#0F172A',
        darkCard: '#1E293B',

        // Semantic & Accent Tokens
        verified: {
          DEFAULT: '#10B981',
          tint: '#ECFDF5',
        },
        vibe: {
          DEFAULT: '#6366F1',
          tint: '#EEF2FF',
        },
        sunset: {
          DEFAULT: '#FB7185',
          tint: '#FFF1F2',
        },
        ice: {
          DEFAULT: '#38BDF8',
          tint: '#E0F2FE',
        },
        success: '#10B981',
        accent: '#FF385C',
        error: '#EF4444',

        // Legacy aliases
        secondaryBlue: '#008CFF',
        mmtBlue: '#008CFF',
        mmtBlueDark: '#065AF3',
        mmtNavy: '#0B192C',
        bmsRed: '#FF385C',
      },
      boxShadow: {
        card: '0 4px 16px rgba(0, 0, 0, 0.05)',
        'card-hover': '0 10px 28px rgba(0, 0, 0, 0.1)',
        'hero-search': '0 8px 28px rgba(0, 0, 0, 0.12)',
        'rausch-float': '0 8px 22px rgba(255, 56, 92, 0.32)',
        'slate-float': '0 10px 24px rgba(15, 23, 42, 0.20)',
      },
    },
  },
  plugins: [],
};
