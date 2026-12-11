import { notFound } from 'next/navigation';

/** Always a 404, so there is no instant shell to validate. */
export const instant = false;

/** Any unknown path under a language gets the site's own not-found page, with header and footer. */
export default function UnknownPage() {
  notFound();
}
