import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'dev.studiofork.app',
  appName: 'StudioFork',
  webDir: 'dist',
  server: {
    url: 'https://studiofork.kksozjiwbx.workers.dev',
    cleartext: false,
    allowNavigation: ['studiofork.kksozjiwbx.workers.dev'],
  },
  ios: {
    contentInset: 'automatic',
    allowsLinkPreview: false,
    backgroundColor: '#111318',
  },
};

export default config;
