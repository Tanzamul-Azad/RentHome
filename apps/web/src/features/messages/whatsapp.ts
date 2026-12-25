import { showNumber } from './messages-api';

/** "01712345678" as WhatsApp addresses it. */
const international = (phone: string) => phone.replace(/\D/g, '').replace(/^0/, '880');

export const whatsappLink = (phone: string, text: string) =>
  `https://wa.me/${international(phone)}?text=${encodeURIComponent(text)}`;

/**
 * Ask for the owner's number and continue on WhatsApp in a new tab. The tab opens with the tap
 * itself, because a browser blocks one that opens after waiting for the answer.
 */
export async function writeOnWhatsApp(listing: string, text: string) {
  const tab = window.open('', '_blank');
  try {
    const { phone } = await showNumber(listing);
    const link = whatsappLink(phone, text);
    if (!tab) return location.assign(link);
    tab.opener = null;
    tab.location.replace(link);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
