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
          <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-base text-red-800">
            Your report did not send. Everything you typed is still here. Check your signal, then tap Send report
            again.
          </p>
        ) : null}
        {hasErrors && sendState !== 'network_error' ? (
          <p className="text-base font-medium text-red-700">Some answers need a change. They are marked above.</p>
        ) : null}
        {formIssues.map((message) => (
          <p key={message} className="text-base text-red-700">
            {message}
          </p>
        ))}
        {sending ? <p className="text-base text-slate-700">Sending your report…</p> : null}
      </div>
      <button
        type="submit"
        disabled={sending}
        aria-busy={sending}
        className="min-h-12 w-full rounded-lg bg-blue-600 px-5 text-base font-semibold text-white hover:bg-blue-500 disabled:cursor-wait disabled:bg-blue-400"
      >
        {sending ? 'Sending…' : 'Send report'}
      </button>
    </div>
  );
}
