import type { ReactNode } from 'react';

export const inputClass =
  'block min-h-11 w-full rounded-lg border border-control bg-surface px-3 py-2 text-base text-ink ' +
  'focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary aria-[invalid=true]:border-danger';

type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
};

/** A label, optional hint and error message around one input. The input sets its own id and aria-describedby. */
export function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-base font-medium text-ink">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {children}
      <FieldError id={id} error={error} />
    </div>
  );
}

export function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={`${id}-error`} className="text-sm font-medium text-danger">
      <span aria-hidden="true">⚠︎ </span>
      {error}
    </p>
  );
}

/** Ids for aria-describedby: the hint (if any) and the error (if any). */
export function describedBy(id: string, hasHint: boolean, error?: string): string | undefined {
  const ids = [hasHint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length ? ids.join(' ') : undefined;
}
