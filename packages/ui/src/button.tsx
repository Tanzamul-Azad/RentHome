import type { ButtonHTMLAttributes, MouseEvent, Ref } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger' | 'on-dark' | 'on-photo';
export type ButtonSize = 'md' | 'lg';

interface StyleOptions {
  variant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  /** Full width (phone forms). */
  block?: boolean | undefined;
}

/**
 * Button look, shared by <Button> and link-buttons in the app. Pressing scales to 0.98 (transform
 * only); colours change instantly. Icons inside are 20 px. The rules are in styles.css.
 */
export function buttonStyles({
  variant = 'primary',
  size = 'lg',
  block = false,
}: StyleOptions = {}) {
  return cn('ui-button', `ui-button-${variant}`, `ui-button-${size}`, block && 'w-full');
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, StyleOptions {
  ref?: Ref<HTMLButtonElement>;
  /** While true the button keeps its place, shows a spinner and the busy text, and ignores taps. */
  loading?: boolean;
  /** The verb in progress ("Sending…"). Defaults to the button's own text. */
  loadingText?: string;
}

/**
 * The one button. It is never disabled to signal an invalid form (the form explains what is
 * missing instead); `disabled` is for actions that truly cannot run.
 */
export function Button({
  variant,
  size,
  block,
  loading = false,
  loadingText,
  className,
  children,
  onClick,
  type = 'button',
  ...props
}: ButtonProps) {
  const guard = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  return (
    <button
      type={type}
      aria-busy={loading || undefined}
      onClick={guard}
      className={cn(buttonStyles({ variant, size, block }), className)}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 aria-hidden="true" className="animate-spin" strokeWidth={2} />
          {loadingText ?? children}
        </>
      ) : (
        children
      )}
    </button>
  );
}
