import { describedBy, Field, FieldError, inputClass } from './Field';
import type { ContactValues, Errors } from './useReportForm';

type Props = {
  values: ContactValues;
  errors: Errors;
  onChange: (key: keyof ContactValues, value: string) => void;
};

/** "How can we reach you?": name (optional), phone and email, with ids `contact-name`, `contact-phone`, `contact-email`. */
export function ContactFields({ values, errors, onChange }: Props) {
  const contactError = errors.contact;
  return (
    <fieldset className="flex flex-col gap-4" aria-describedby="contact-hint">
      <legend className="text-lg font-semibold text-slate-900">How can we reach you?</legend>
      <p id="contact-hint" className="mt-1 text-sm text-slate-600">
        Give a phone number, an email, or both. We need at least one. We store your contact details and never show
        them on your report.
      </p>

      <Field id="contact-name" label="Your name (optional)" error={errors['contact.name']}>
        <input
          id="contact-name"
          name="name"
          type="text"
          autoComplete="name"
          value={values.name}
          onChange={(e) => onChange('name', e.target.value)}
          aria-invalid={errors['contact.name'] ? true : undefined}
          aria-describedby={describedBy('contact-name', false, errors['contact.name'])}
          className={inputClass}
        />
      </Field>

      <Field id="contact-phone" label="Phone" error={errors['contact.phone']}>
        <input
          id="contact-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={values.phone}
          onChange={(e) => onChange('phone', e.target.value)}
          aria-invalid={errors['contact.phone'] || contactError ? true : undefined}
          aria-describedby={
            [describedBy('contact-phone', false, errors['contact.phone']), contactError ? 'contact-error' : null]
              .filter(Boolean)
              .join(' ') || undefined
          }
          className={inputClass}
        />
      </Field>

      <Field id="contact-email" label="Email" error={errors['contact.email']}>
        <input
          id="contact-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={values.email}
          onChange={(e) => onChange('email', e.target.value)}
          aria-invalid={errors['contact.email'] || contactError ? true : undefined}
          aria-describedby={
            [describedBy('contact-email', false, errors['contact.email']), contactError ? 'contact-error' : null]
              .filter(Boolean)
              .join(' ') || undefined
          }
          className={inputClass}
        />
      </Field>
      <FieldError id="contact" error={contactError} />
    </fieldset>
  );
}
