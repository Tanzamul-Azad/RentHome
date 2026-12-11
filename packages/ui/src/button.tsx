import type { ButtonHTMLAttributes, MouseEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger' | 'on-dark';
export type ButtonSize = 'md' | 'lg';

interface StyleOptions {
  variant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  /** Full width (phone forms). */
  block?: boolean | undefined;
}

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-navy text-canvas hover:bg-ink',
  secondary: 'border border-line-strong bg-surface text-ink hover:border-ink',
  quiet: 'text-navy hover:bg-subtle',
  danger: 'border border-accent/40 bg-surface text-accent hover:bg-accent-soft',
  'on-dark': 'bg-canvas text-ink hover:bg-surface',
};

const sizes: Record<ButtonSize, string> = {
  md: 'h-11 px-4',
  lg: 'h-12 px-6',
};

/**
 * Button look, shared by <Button> and link-buttons in the app. Pressing scales to 0.98 (transform
 * only); colours change instantly. Icons inside are 20 px.
 */
export function buttonStyles({ variant = 'primary', size = 'lg', block = false }: StyleOptions = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-sm text-[15px] font-medium whitespace-nowrap select-none',
    'transition-transform duration-150 ease-soft active:scale-[0.98] [&_svg]:size-5 [&_svg]:shrink-0',
    'disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress',
    variants[variant],
    sizes[size],
    block && 'w-full',
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, StyleOptions {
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
