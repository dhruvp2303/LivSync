import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.livsync.app',
  appName: 'LivSync',
  webDir: 'dist',
  plugins: {
    SplashScreen: {
      backgroundColor: '#FFFFFF',
      launchShowDuration: 1500,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#FFFFFF',
    },
  },
};

export default config;
