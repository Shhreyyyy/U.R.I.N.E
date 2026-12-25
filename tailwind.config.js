export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['"JetBrains Mono"', '"IBM Plex Mono"', '"SFMono-Regular"', 'Consolas', '"Liberation Mono"', 'monospace'],
        display: ['"Orbitron"', '"Rajdhani"', '"JetBrains Mono"', 'Consolas', 'monospace'],
      },
      colors: {
        void: '#02060c',
        panel: '#07111d',
        cyan: {
          glow: '#39e6ff',
        },
      },
    },
  },
  plugins: [],
};
