'use client';

import { useRef, useState, type FormEvent } from 'react';
import type { AccountDetails } from '@findspace/contracts';
import { Button } from '@findspace/ui/button';
import { ChoiceChips } from '@findspace/ui/choice';
import { FieldSet } from '@findspace/ui/field';
import { setSessionUser, sessionKnown } from '@/features/auth/session';
import { AboutFields, aboutErrors, aboutProfile } from '@/features/auth/about-fields';
import { editAccount } from './account-api';
import type { AccountProps } from './account-workspace';
import { EditActions } from './edit-actions';
import { Section } from './section';
import { useSave } from './use-save';

export interface SectionProps extends AccountProps {
  details: AccountDetails;
  onSaved: (details: AccountDetails) => void;
}

/** Who the person is: read as lines, changed as the same questions sign-up asked. */
export function AboutSection({ details, onSaved, locale, text }: SectionProps) {
  const { account: t, about: a } = text;
  const [editing, setEditing] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const close = () => {
    setEditing(false);
    requestAnimationFrame(() => opener.current?.focus());
  };
  const lines = [
    { label: t.name, value: [details.firstName, details.lastName].filter(Boolean).join(' ') },
    { label: a.gender, value: details.gender && a.genders[details.gender], note: t.genderNote },
    {
      label: t.work,
      value:
        details.occupation &&
        [a.occupations[details.occupation], details.institution].filter(Boolean).join(', '),
    },
    { label: t.here, value: details.intent && a.intents[details.intent].label },
    { label: t.language, value: t.languages[details.language] },
  ];
  return (
    <Section
      ground="white"
      title={t.about}
      action={
        !editing && (
          <Button ref={opener} variant="secondary" size="md" onClick={() => setEditing(true)}>
            {t.change}
          </Button>
        )
      }
    >
      {editing ? (
        <AboutForm
          details={details}
          onSaved={onSaved}
          onClose={close}
          locale={locale}
          text={text}
        />
      ) : (
        <dl className="mt-2 divide-y divide-line">
          {lines.map((line) => (
            <div
              key={line.label}
              className="grid items-baseline gap-x-6 py-3.5 sm:grid-cols-[13rem_1fr]"
            >
              <dt className="text-[15px] text-muted">{line.label}</dt>
              <dd className="text-[17px] break-words">
                {line.value || <span className="text-muted">{t.unset}</span>}
                {line.note && <span className="block text-sm text-muted">{line.note}</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Section>
  );
}

function AboutForm({ details, onSaved, onClose, text }: SectionProps & { onClose: () => void }) {
  const { account: t, about: a, common } = text;
  const { version } = details;
  const [answers, setAnswers] = useState({ ...details });
  const [tried, setTried] = useState(false);
  const { busy, problem, save, changed } = useSave(t, onSaved);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTried(true);
    const profile = aboutProfile(answers);
    if (!profile) {
      event.currentTarget.querySelector<HTMLElement>('input')?.focus();
      return;
    }
    const kept = await save((key) =>
      editAccount({ ...profile, language: answers.language, version }, key),
    );
    if (!kept) return;
    const user = await sessionKnown();
    if (user) setSessionUser({ ...user, firstName: profile.firstName, intent: profile.intent });
    onClose();
  };

  return (
    <form noValidate onSubmit={submit} className="mt-4 flex flex-col gap-7">
      <AboutFields
        answers={answers}
        onChange={(next) => {
          changed();
          setAnswers({ ...answers, ...next });
        }}
        errors={tried ? aboutErrors(answers, a) : null}
        a={a}
        errorPrefix={common.errorPrefix}
        optional={common.optional}
      />
      <FieldSet legend={t.language} errorPrefix={common.errorPrefix}>
        <ChoiceChips
          name="language"
          value={[answers.language]}
          onChange={([language = details.language]) => {
            changed();
            setAnswers({ ...answers, language });
          }}
          options={(['bn', 'en'] as const).map((value) => ({ value, label: t.languages[value] }))}
        />
      </FieldSet>
      <EditActions problem={problem} busy={busy} onCancel={onClose} t={t} />
    </form>
  );
}
