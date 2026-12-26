import {
  AssistantAbout,
  assistantLimits,
  AssistantReply,
  type AssistantQuestion,
} from '@findspace/contracts';
import { api } from '@/lib/api';

/** Loaded on demand: it brings Zod. */

/** Sends the latest turns, cut to what the server takes. */
export function askAssistant({ turns, ...question }: AssistantQuestion) {
  const body: AssistantQuestion = {
    ...question,
    turns: turns
      .slice(-assistantLimits.turns)
      .map(({ who, text }) => ({ who, text: text.slice(0, assistantLimits.turn) })),
  };
  return api('/v1/assistant', { method: 'POST', body, schema: AssistantReply });
}

export const aboutAssistant = () => api('/v1/assistant', { schema: AssistantAbout });
