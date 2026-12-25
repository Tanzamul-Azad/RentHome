import { cookies } from 'next/headers';
import { panelCookie, type PanelName } from './panels';

/** What this visitor chose for a panel, if anything. Call it only where the page is already dynamic. */
export async function readPanel(name: PanelName): Promise<string | undefined> {
  return (await cookies()).get(panelCookie(name))?.value;
}
