/** The panels whose size or state is remembered. Each has a small cookie, so the server draws it right. */
export type PanelName = 'rail' | 'map' | 'queue' | 'inbox';
export const panelCookie = (name: PanelName) => `panel-${name}`;

/** Remembers a panel for a year. It holds a size or "closed", nothing about the person. */
export function rememberPanel(name: PanelName, value: string) {
  document.cookie = `${panelCookie(name)}=${value}; path=/; max-age=31536000; samesite=lax`;
}
