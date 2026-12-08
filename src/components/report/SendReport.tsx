import type { SendState } from './useReportForm';

type Props = {
  sendState: SendState;
  hasErrors: boolean;
  formIssues: string[];
};

/** The live messages and the "Send report" button at the bottom of a report form. */
export function SendReport({ sendState, hasErrors, formIssues }: Props) {
  const sending = sendState === 'sending';
  return (
    <div className="flex flex-col gap-3">
      <div aria-live="polite" className="flex flex-col gap-2">
        {sendState === 'network_error' ? (
          <p className="rounded-lg border border-danger bg-danger-tint p-3 text-base text-danger">
            <span aria-hidden="true">⚠︎ </span>
            Your report did not send. Everything you typed is still here. Check your signal, then tap Send report
            again.
          </p>
        ) : null}
        {hasErrors && sendState !== 'network_error' ? (
          <p className="text-base font-medium text-danger">
            <span aria-hidden="true">⚠︎ </span>
            Some answers need a change. They are marked above.
          </p>
        ) : null}
        {formIssues.map((message) => (
          <p key={message} className="text-base text-danger">
            <span aria-hidden="true">⚠︎ </span>
            {message}
          </p>
        ))}
        {sending ? <p className="text-base text-muted">Sending your report…</p> : null}
      </div>
      <button
        type="submit"
        disabled={sending}
        aria-busy={sending}
        className="min-h-12 w-full rounded-lg bg-primary px-5 text-base font-semibold text-on-primary hover:bg-primary-hover disabled:cursor-wait disabled:opacity-50"
      >
        {sending ? 'Sending…' : 'Send report'}
      </button>
    </div>
  );
}
