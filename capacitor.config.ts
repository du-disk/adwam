import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.adwam.app',
  appName: 'Adwam',
  webDir: 'dist',
  android: { backgroundColor: '#F3F3EF' },
  ios: { backgroundColor: '#F3F3EF', contentInset: 'never' },
  plugins: {
    // Edge-to-edge webview: env(safe-area-inset-*) carries the real status/navigation bar sizes.
    SystemBars: { insetsHandling: 'native', initialViewportFitValueHint: 'cover' },
    LocalNotifications: { smallIcon: 'ic_stat_adwam', iconColor: '#2F6F5A' },
    // Native Google account picker (no browser page). Only Google is bundled.
    SocialLogin: { providers: { google: true, facebook: false, apple: false, twitter: false }, logLevel: 1 },
  },
}

export default config
