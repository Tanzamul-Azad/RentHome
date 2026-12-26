import type { KeyboardEvent } from 'react';
import { Building2, KeyRound, Search } from 'lucide-react';
import {
  genders,
  institutionMax,
  intents,
  nameMax,
  occupations,
  type Gender,
  type Intent,
  type Occupation,
} from '@findspace/contracts';
import { ChoiceCards, ChoiceChips } from '@findspace/ui/choice';
import { Field, FieldSet, TextInput } from '@findspace/ui/field';
import type { AuthText } from './auth-text';

export interface AboutAnswers {
  firstName: string;
  lastName: string;
  intent: Intent | null;
  gender: Gender | null;
  occupation: Occupation | null;
  institution: string;
}

type Errors = ReturnType<typeof aboutErrors>;

/** What is still wrong with the answers, per field, in words. */
export function aboutErrors(answers: AboutAnswers, a: AuthText['about']) {
  return {
    firstName:
      answers.firstName.trim() === ''
        ? a.firstNameEmpty
        : answers.firstName.length > nameMax
          ? a.nameTooLong
          : null,
    lastName: answers.lastName.length > nameMax ? a.nameTooLong : null,
    intent: answers.intent ? null : a.intentEmpty,
    gender: answers.gender ? null : a.genderEmpty,
    institution: answers.institution.length > institutionMax ? a.institutionTooLong : null,
  };
}

/** The answers as the API takes them, or null while something is missing or too long. */
export function aboutProfile(answers: AboutAnswers) {
  const { intent, gender, occupation } = answers;
  const firstName = answers.firstName.trim();
  const lastName = answers.lastName.trim();
  const institution = answers.institution.trim();
  const short =
    firstName.length <= nameMax &&
    lastName.length <= nameMax &&
    institution.length <= institutionMax;
  if (!firstName || !short || !intent || !gender) return null;
  return {
    firstName,
    lastName,
    intent,
    gender,
    occupation,
    institution: occupation && institution ? institution : null,
  };
}

const intentIcons = { find: <Search />, list: <KeyRound />, both: <Building2 /> } as const;

/**
 * Phone keyboards label Enter "Next" here, so it moves on to the next question rather than
 * submitting a form whose choices below are still empty.
 */
const nextOnEnter = (selector: string) => (event: KeyboardEvent<HTMLInputElement>) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  event.currentTarget.form?.querySelector<HTMLElement>(selector)?.focus();
};

interface AboutFieldsProps {
  answers: AboutAnswers;
  onChange: (answers: AboutAnswers) => void;
  /** Null until the person first tries to save. */
  errors: Errors | null;
  /** What follows the last text box, for the keyboard's "Next". Without it Enter submits. */
  after?: string;
  a: AuthText['about'];
  errorPrefix: string;
  optional: string;
}

/** The questions about a person: asked at sign-up, changed on their account page. */
export function AboutFields({
  answers,
  onChange,
  errors,
  after,
  a,
  errorPrefix,
  optional,
}: AboutFieldsProps) {
  const { occupation } = answers;
  const set = (change: Partial<AboutAnswers>) => onChange({ ...answers, ...change });
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="about-firstName"
          label={a.firstName}
          hint={a.nameHint}
          error={errors?.firstName ?? null}
          errorPrefix={errorPrefix}
        >
          {(ids) => (
            <TextInput
              {...ids}
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint="next"
              onKeyDown={nextOnEnter('#about-lastName')}
              maxLength={nameMax + 10}
              value={answers.firstName}
              onChange={(event) => set({ firstName: event.target.value })}
            />
          )}
        </Field>
        <Field
          id="about-lastName"
          label={a.lastName}
          optional={optional}
          error={errors?.lastName ?? null}
          errorPrefix={errorPrefix}
        >
          {(ids) => (
            <TextInput
              {...ids}
              autoComplete="family-name"
              autoCapitalize="words"
              enterKeyHint="next"
              onKeyDown={nextOnEnter('#about-intent input')}
              maxLength={nameMax + 10}
              value={answers.lastName}
              onChange={(event) => set({ lastName: event.target.value })}
            />
          )}
        </Field>
      </div>

      <FieldSet
        id="about-intent"
        legend={a.intent}
        error={errors?.intent ?? null}
        errorPrefix={errorPrefix}
      >
        <ChoiceCards
          name="intent"
          columns={1}
          value={answers.intent}
          onChange={(intent) => set({ intent })}
          invalid={!!errors?.intent}
          options={intents.map((value) => ({
            value,
            label: a.intents[value].label,
            description: a.intents[value].description,
            icon: intentIcons[value],
          }))}
        />
      </FieldSet>

      <FieldSet
        id="about-gender"
        legend={a.gender}
        hint={a.genderHint}
        error={errors?.gender ?? null}
        errorPrefix={errorPrefix}
      >
        <ChoiceChips
          name="gender"
          value={answers.gender ? [answers.gender] : []}
          onChange={([gender = null]) => set({ gender })}
          options={genders.map((value) => ({ value, label: a.genders[value] }))}
        />
      </FieldSet>

      <FieldSet legend={a.occupation} optional={optional} errorPrefix={errorPrefix}>
        <ChoiceChips
          name="occupation"
          value={occupation ? [occupation] : []}
          onChange={([value = null]) => set({ occupation: value })}
          options={occupations.map((value) => ({ value, label: a.occupations[value] }))}
        />
        {occupation && (
          <Field
            id="about-institution"
            className="mt-4"
            label={a.institution[occupation]}
            optional={optional}
            hint={a.institutionHint}
            error={errors?.institution ?? null}
            errorPrefix={errorPrefix}
          >
            {(ids) => (
              <TextInput
                {...ids}
                autoComplete={occupation === 'job' ? 'organization' : 'off'}
                autoCapitalize="words"
                enterKeyHint={after ? 'next' : 'done'}
                {...(after && { onKeyDown: nextOnEnter(after) })}
                value={answers.institution}
                onChange={(event) => set({ institution: event.target.value })}
              />
            )}
          </Field>
        )}
      </FieldSet>
    </>
  );
}
