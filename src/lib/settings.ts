export const SETTINGS_SECTIONS = [
  'edit-profile',
  'account',
  'privacy',
  'security',
  'change-password',
  'notifications',
  'dark-theme',
  'help',
  'about',
  'logout',
] as const;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];
