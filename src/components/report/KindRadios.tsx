import type { AnimalKind } from '@/lib/types/common';
import { FieldError } from './Field';
import { animalKinds } from './kinds';

/** Shared look for a big radio option: the whole label is the touch target. */
export const radioLabelClass =
  'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-200';

export const radioInputClass = 'h-5 w-5 accent-blue-600';

type Props = {
  value: AnimalKind | '';
  error?: string;
  onChange: (kind: AnimalKind) => void;
};

/** "What kind of animal?" as a grid of radios with ids `kind-DOG`, `kind-CAT`, … */
export function KindRadios({ value, error, onChange }: Props) {
  return (
    <fieldset
      className="flex flex-col gap-1.5"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? 'kind-error' : undefined}
    >
      <legend className="mb-1.5 text-base font-medium text-slate-900">What kind of animal?</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {animalKinds.map((k) => (
          <label key={k.value} htmlFor={`kind-${k.value}`} className={radioLabelClass}>
            <input
              id={`kind-${k.value}`}
              type="radio"
              name="kind"
              value={k.value}
              checked={value === k.value}
              onChange={() => onChange(k.value)}
              className={radioInputClass}
            />
            {k.label}
          </label>
        ))}
      </div>
      <FieldError id="kind" error={error} />
    </fieldset>
  );
}
