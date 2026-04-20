import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'Menlo', 'monospace'],
      },
      colors: {
        bg: '#080808',
        surface: '#111111',
        border: '#1e1e1e',
        muted: '#333333',
        dim: '#666666',
        bull: '#00e676',
        bear: '#ff3d57',
        warn: '#ffaa00',
        info: '#00bfff',
      },
    },
  },
  plugins: [],
}

export default config
