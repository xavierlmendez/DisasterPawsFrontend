import { describedBy, Field, inputClass } from './Field';

type Props = {
  id: string;
  name: string;
  label: string;
  hint: string;
  value: string;
  /** Latest allowed value (now), as a `datetime-local` string. */
  max?: string;
  error?: string;
  /** Moves `max` up to the current time when the field gets focus. */
  onRefreshMax: () => void;
  onChange: (value: string) => void;
};

/** A `datetime-local` field for a moment that has already happened. */
export function PastDateTimeField({ id, name, label, hint, value, max, error, onRefreshMax, onChange }: Props) {
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <input
        id={id}
        name={name}
        type="datetime-local"
        required
        max={max}
        value={value}
        onFocus={onRefreshMax}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, true, error)}
        className={inputClass}
      />
    </Field>
  );
}
