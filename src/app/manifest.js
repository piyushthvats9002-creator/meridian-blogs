import { getAppConfig } from '@/lib/env';

export default function manifest() {
  const { appName, appTagline } = getAppConfig();
  return {
    name: `${appName} — Editorial Knowledge Platform`,
    short_name: appName,
    description: appTagline,
    start_url: '/',
    display: 'standalone',
    background_color: '#fcfcfa',
    theme_color: '#1d4ed8',
  };
}
