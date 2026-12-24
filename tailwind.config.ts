import type { Config } from 'tailwindcss'
import typography from '@tailwindcss/typography'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // Text colours darkened to reach WCAG 4.5:1 on white, cream and the
      // pale brand tints. Text only: borders and fills keep their own shades.
      textColor: {
        gray: { 400: '#646b78', 500: '#565d69' },
        brand: { 500: '#a63d82', 600: '#a63d82' },
        red: { 500: '#c81e1e', 600: '#c81e1e' },
        green: { 600: '#137a37' },
        amber: { 600: '#a84f08' },
      },
      ringColor: {
        brand: { 200: '#a63d82', 300: '#a63d82' },
      },
      colors: {
        brand: {
          50:  '#fef0f8',
          100: '#fcd8ef',
          200: '#f9b0de',
          300: '#f37ec5',
          400: '#e853ae',
          500: '#d6409a',
          600: '#c653a0', // primary magenta
          700: '#a63d82',
          800: '#852d66',
          900: '#6b204f', // dark text / primary CTA
          950: '#420c30',
        },
        border: '#E5E7EB',
        blush: {
          50:  '#fff1f3',
          100: '#ffdde2',
          200: '#ffb8c3',
          300: '#ff8fa0',
          400: '#f5637e',
          500: '#ec5473', // coral accent
          600: '#cc3055',
          700: '#b82a49',
          800: '#97233b',
          900: '#7e2034',
        },
        cream: '#fff5db',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [typography],
}

export default config
