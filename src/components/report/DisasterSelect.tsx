import { describedBy, Field, inputClass } from './Field';
import type { DisasterList } from './useReportForm';

type Props = {
  list: DisasterList;
  value: string;
  error?: string;
  onChange: (disasterId: string) => void;
  onRetry: () => void;
};

/** "Which disaster are you in?", with a retry when the list could not load. The select's id is `disaster`. */
export function DisasterSelect({ list, value, error, onChange, onRetry }: Props) {
  return (
    <Field id="disaster" label="Which disaster are you in?" error={error}>
      {list.state === 'failed' ? (
        <div id="disaster-hint" className="flex flex-col gap-2 rounded-lg border border-warning bg-warning-tint p-3">
          <p className="text-sm text-warning">
            <span aria-hidden="true">! </span>
            We could not load the list of disasters. Check your signal, then try again. You can keep filling in the
            rest of the form.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 self-start rounded-lg border border-control bg-surface px-4 text-base font-medium text-ink hover:bg-bg"
          >
            Try again
          </button>
        </div>
      ) : null}
      <select
        id="disaster"
        name="disasterId"
        required
        disabled={list.state !== 'ready'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy('disaster', list.state === 'failed', error)}
        className={`${inputClass} disabled:bg-bg disabled:text-muted`}
      >
        {list.state === 'loading' ? <option value="">Loading disasters…</option> : null}
        {list.state === 'failed' ? <option value="">Not loaded</option> : null}
        {list.state === 'ready' ? (
          <>
            {list.disasters.length !== 1 ? (
              <option value="">{list.disasters.length === 0 ? 'No open disasters' : 'Choose a disaster'}</option>
            ) : null}
            {list.disasters.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}, {d.region}
              </option>
            ))}
          </>
        ) : null}
      </select>
      {list.state === 'ready' && list.disasters.length === 0 ? (
        <p className="text-sm text-muted">
          There are no open disasters right now, so a report cannot be filed yet. Please try again later.
        </p>
      ) : null}
    </Field>
  );
}
