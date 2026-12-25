import { z } from 'zod';
import { BlockId } from './areas';
import { Category, PhotoUrl } from './listing';

/** The place a "still vacant?" link asks about (POST /v1/vacancy/look). */
export const VacancyPlace = z.object({
  category: Category,
  block: BlockId,
  rent: z.number().int().nonnegative(),
  photoUrl: PhotoUrl.nullable(),
  confirmedAt: z.iso.datetime({ offset: true }),
});
export type VacancyPlace = z.infer<typeof VacancyPlace>;

export const vacancyAnswers = ['confirm', 'rented'] as const;
export type VacancyAnswer = (typeof vacancyAnswers)[number];
