import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor shell configuration.
 * Replace appId and appName before store submission.
 * Native projects are generated with: bun run cap:add:ios / cap:add:android
 */
const config: CapacitorConfig = {
  appId: 'com.example.appplaceholder',
  appName: '[App Name]',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
