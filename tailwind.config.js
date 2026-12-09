/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Shared semantic channels: CSS and utilities always resolve the same palette.
        
        // Backgrounds
        'bg-primary': 'rgb(var(--bg-primary-rgb) / <alpha-value>)',
        'bg-surface': 'rgb(var(--bg-surface-rgb) / <alpha-value>)',
        'bg-grid': 'rgb(var(--bg-grid-rgb) / <alpha-value>)',
        
        // Text
        'text-primary': 'rgb(var(--text-primary-rgb) / <alpha-value>)',
        'text-secondary': 'rgb(var(--text-secondary-rgb) / <alpha-value>)',
        'text-tertiary': 'rgb(var(--text-tertiary-rgb) / <alpha-value>)',
        
        // Accent
        // Resolved from CSS variables so a palette override on <html> recolours everything.
        'accent': 'rgb(var(--accent-rgb) / <alpha-value>)',
        'accent-muted': 'rgb(var(--accent-rgb) / 0.1)',
        'accent-light': 'rgb(var(--accent-light-rgb) / <alpha-value>)',
        'accent-dark': 'rgb(var(--accent-dark-rgb) / <alpha-value>)',
        'accent-deep': 'rgb(var(--accent-deep-rgb) / <alpha-value>)',
        'accent-hover': 'rgb(var(--accent-hover-rgb) / <alpha-value>)',
        
        'on-accent': 'rgb(var(--on-accent-rgb) / <alpha-value>)',

        // Borders
        'border-subtle': 'rgb(var(--border-subtle-rgb) / <alpha-value>)',
        'border-accent': 'rgb(var(--accent-rgb) / <alpha-value>)',
        
        // Legacy compatibility
        background: {
          DEFAULT: 'rgb(var(--bg-primary-rgb) / <alpha-value>)',
          light: 'rgb(var(--bg-surface-rgb) / <alpha-value>)',
        },
        text: {
          DEFAULT: 'rgb(var(--text-primary-rgb) / <alpha-value>)',
          light: 'rgb(var(--text-secondary-rgb) / <alpha-value>)',
          muted: 'rgb(var(--text-tertiary-rgb) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          dark: 'rgb(var(--accent-dark-rgb) / <alpha-value>)',
        },
        brand: {
          beige: 'rgb(var(--bg-primary-rgb) / <alpha-value>)',
          card: 'rgb(var(--bg-surface-rgb) / <alpha-value>)',
          cardHover: 'rgb(var(--bg-hover-rgb) / <alpha-value>)',
          green: 'rgb(var(--accent-rgb) / <alpha-value>)',
        },
      },
      fontFamily: {
        // MONO ONLY: All typography uses IBM Plex Mono
        sans: ['var(--font-ibm-plex-mono)', 'monospace'],
        serif: ['var(--font-ibm-plex-mono)', 'monospace'],
        mono: ['var(--font-ibm-plex-mono)', 'monospace'],
      },
      fontSize: {
        'display': ['clamp(40px, 5vw, 72px)', { lineHeight: '1.1', letterSpacing: '-0.025em' }],
        'headline': ['clamp(28px, 3.5vw, 48px)', { lineHeight: '1.15', letterSpacing: '-0.025em' }],
        'title-lg': ['22px', { lineHeight: '1.25', letterSpacing: '-0.02em' }],
        'title-md': ['18px', { lineHeight: '1.3', letterSpacing: '-0.02em' }],
        'title-sm': ['16px', { lineHeight: '1.35', letterSpacing: '-0.01em' }],
        'subhead': ['20px', { lineHeight: '1.3', letterSpacing: '0' }],
        'body': ['15px', { lineHeight: '1.65', letterSpacing: '0' }],
        'label': ['11px', { lineHeight: '1.4', letterSpacing: '0.08em' }],
        'caption': ['10px', { lineHeight: '1.4', letterSpacing: '0.05em' }],
      },
      letterSpacing: {
        'tight': '-0.025em',
        'headline': '-0.02em',
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
      },
      maxWidth: {
        'content': '1400px',
      },
      transitionTimingFunction: {
        'trace': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
}
