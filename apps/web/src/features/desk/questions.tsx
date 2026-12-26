'use client';

import { useCallback } from 'react';
import type { StaffQuestion } from '@findspace/contracts';
import { MessageCircleQuestion } from 'lucide-react';
import { fill, formatAgo, formatNumber } from '@findspace/i18n/format';
import { Segmented, WorkspaceHead } from '@/features/workspace/shared';
import { Cases, type Case } from './cases';
import { fetchQuestions } from './desk-api';
import type { SectionProps } from './desk-props';
import { Loaded, Nothing } from './loaded';
import { onProblem } from './problem';
import { QuestionCase } from './question-case';
import { go } from './route';
import { useFetched } from './use-fetched';

/** What people wrote to us from the help page. */
export function QuestionsSection(props: SectionProps) {
  const { data, path, overview, say } = props;
  const { d, locale, now } = data;
  const words = d.questionsView;
  const view = path[0] === 'answered' ? 'answered' : 'waiting';
  const list = useFetched(useCallback(() => fetchQuestions(view), [view]));
  const waiting = list.data?.waiting ?? overview.data?.queues.questions.waiting ?? 0;
  const number = (n: number) => formatNumber(n, locale);
  const reload = () => {
    list.reload();
    overview.reload();
  };
  const asCase = (question: StaffQuestion): Case => ({
    id: question.reference,
    title: data.topics[question.topic] ?? question.topic,
    detail: question.text,
    when: formatAgo(new Date(question.answeredAt ?? question.createdAt), new Date(now), locale),
    words: `${question.reference} ${question.text} ${question.replyTo}`,
  });
  const heading =
    view === 'answered'
      ? { title: words.answeredTitle, lede: words.answeredLede }
      : {
          title:
            waiting === 0
              ? words.none
              : waiting === 1
                ? words.one
                : fill(words.many, { n: number(waiting) }),
          lede: waiting === 0 ? words.next : words.lede,
        };
  return (
    <>
      <WorkspaceHead {...heading} />
      <div className="mb-6">
        <Segmented
          label={d.views}
          value={view}
          onChange={(next) => (next === 'answered' ? go('questions', next) : go('questions'))}
          options={[
            { id: 'waiting', label: words.waiting, count: number(waiting) },
            { id: 'answered', label: words.answered },
          ]}
        />
      </div>
      <Loaded key={view} from={list} d={d} className="h-96">
        {({ questions }) => {
          // While the other list is on its way, the old one is not shown under the new name.
          const shown = questions.filter((one) => !!one.answeredAt === (view === 'answered'));
          if (shown.length === 0)
            return view === 'answered' ? (
              <Nothing icon={MessageCircleQuestion}>{words.answeredNone}</Nothing>
            ) : null;
          return (
            <Cases
              key={view}
              at={['questions', view]}
              cases={shown.map(asCase)}
              more={view === 'waiting' ? waiting - shown.length : 0}
              search={words.search}
              data={data}
            >
              {(id) => {
                const question = shown.find(({ reference }) => reference === id);
                return (
                  question && (
                    <QuestionCase
                      question={question}
                      data={data}
                      onAnswered={(emailed) => {
                        say({
                          ok: true,
                          text: fill(emailed ? words.sent : words.kept, { reference: id }),
                        });
                        list.change((old) => ({
                          questions: old.questions.filter((one) => one.reference !== id),
                          waiting: old.waiting - 1,
                        }));
                        window.scrollTo({ top: 0 });
                        reload();
                      }}
                      onProblem={onProblem(props, reload)}
                    />
                  )
                );
              }}
            </Cases>
          );
        }}
      </Loaded>
    </>
  );
}
