import { Fragment, type ReactNode } from 'react';

/** Like `fill`, but placeholders may be elements: "Agree to our {terms}" with a link in place. */
export function FillNodes({ text, values }: { text: string; values: Record<string, ReactNode> }) {
  return text.split(/(\{\w+\})/g).map((part, i) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    return <Fragment key={i}>{key !== undefined && key in values ? values[key] : part}</Fragment>;
  });
}
