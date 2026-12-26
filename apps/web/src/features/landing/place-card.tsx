import Link from 'next/link';
import type { Locale } from '@findspace/i18n/locales';
import { ListingPhoto } from '../listing/listing-photo';

export interface Place {
  id: string;
  photo: string;
  alt: string;
  title: string;
  fresh: boolean;
  confirmed: string;
  travel: string;
  check: string;
  monthly: string;
  period: string;
  moveIn: string;
}

export function PlacePhoto({ place, unavailable }: { place: Place; unavailable: string }) {
  return (
    <div className="ph">
      <ListingPhoto
        src={place.photo}
        alt={place.alt}
        sizes="(max-width: 600px) 72vw, 340px"
        quality={60}
        unavailable={unavailable}
      />
    </div>
  );
}

/** Everything on a landing card but its photo. */
export function PlaceFacts({ place, locale }: { place: Place; locale: Locale }) {
  return (
    <>
      <span className="fresh" data-recent={place.fresh}>
        <span className="dot" />
        {place.confirmed}
      </span>
      <div className="body">
        <p className="price num">
          {place.monthly} <small>{place.period}</small>
        </p>
        <h3>
          <Link
            className="stretch"
            href={`/${locale}/listing/${place.id}`}
            transitionTypes={['nav-forward']}
          >
            {place.title}
          </Link>
        </h3>
        <p className="meta">{place.travel}</p>
        <p className="meta num">{place.moveIn}</p>
        {place.check && (
          <p className="proof">
            <span className="ev">{place.check}</span>
          </p>
        )}
      </div>
    </>
  );
}
