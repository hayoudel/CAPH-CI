import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import type React from 'react';

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  hint?: ReactNode;
  error?: string;
}

/** Libellé visible, aide et erreur reliés au champ (aria-describedby) ; jamais de placeholder en guise de libellé. */
export const TextField = forwardRef<HTMLInputElement, FieldProps>(function TextField({ label, hint, error, required, type = 'text', ...rest }, ref) {
  const id = useId();
  const hintId = `${id}-hint`, errId = `${id}-err`;
  const describedBy = [hint ? hintId : '', error ? errId : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}{required && <span className="field__req" aria-hidden="true"> *</span>}
        {required && <span className="sr-only"> (obligatoire)</span>}
      </label>
<input
  ref={ref}
  id={id}
  className="input w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 hover:border-gray-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
  type={type}
  required={required}
  aria-invalid={error ? true : undefined}
  aria-describedby={describedBy}
  {...rest}
/>      {hint && <div className="field__hint" id={hintId}>{hint}</div>}
      {error && <p className="field__error" id={errId}>{error}</p>}
    </div>
  );
});

/** Mot de passe avec bouton « Afficher » : utile à tous, indispensable pour les saisies difficiles. */

/** Champ mot de passe avec bouton afficher/masquer intégré. */
export const PasswordField = forwardRef<HTMLInputElement, FieldProps>(
  function PasswordField(
    { label, hint, error, required, ...rest },
    ref,
  ) {
    const id = useId();
    const hintId = `${id}-hint`;
    const errId = `${id}-err`;

    const [shown, setShown] = useState(false);

    const describedBy =
      [hint ? hintId : '', error ? errId : '']
        .filter(Boolean)
        .join(' ') || undefined;

    return (
      <div className="field">
        <label className="field__label" htmlFor={id}>
          {label}
          {required && (
            <span className="field__req" aria-hidden="true"> *</span>
          )}
          {required && (
            <span className="sr-only"> (obligatoire)</span>
          )}
        </label>

        <div className="relative w-full">
          <input
            ref={ref}
            id={id}
            className="input w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-3 pr-20 text-sm text-gray-900 shadow-sm outline-none transition hover:border-gray-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            type={shown ? 'text' : 'password'}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            {...rest}
          />

          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-emerald-700 hover:text-emerald-900 focus:outline-none focus:underline"
            onClick={() => setShown((s) => !s)}
            aria-pressed={shown}
          >
            {shown ? 'Masquer' : 'Afficher'}
            <span className="sr-only"> le mot de passe</span>
          </button>
        </div>

        {hint && (
          <div className="field__hint" id={hintId}>
            {hint}
          </div>
        )}

        {error && (
          <p className="field__error" id={errId}>
            {error}
          </p>
        )}
      </div>
    );
  },
);


export function Checkbox({ label, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> & { label: string }) {
  const id = useId();
  return (
    <label className="check" htmlFor={id}>
      <input id={id} type="checkbox" {...rest} />
      <span>{label}</span>
    </label>
  );
}

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string; hint?: ReactNode; error?: string; options: { value: string; label: string }[]; placeholder?: string;
}
export const SelectField = forwardRef<HTMLSelectElement, SelectProps>(function SelectField({ label, hint, error, options, placeholder, required, ...rest }, ref) {
  const id = useId();
  const hintId = `${id}-hint`, errId = `${id}-err`;
  const describedBy = [hint ? hintId : '', error ? errId : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}{required && <span className="field__req" aria-hidden="true"> *</span>}
        {required && <span className="sr-only"> (obligatoire)</span>}
      </label>
      <select ref={ref} id={id} className="input select w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm outline-none transition hover:border-gray-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" required={required} aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {hint && <div className="field__hint" id={hintId}>{hint}</div>}
      {error && <p className="field__error" id={errId}>{error}</p>}
    </div>
  );
});

/** Groupe de cases à cocher : un <fieldset> avec légende, lu comme un groupe par les lecteurs d'écran. */
export function CheckGroup({ legend, hint, error, items, selected, onChange, disabled, required }: {
  legend: string; hint?: ReactNode; error?: string; items: { id: string; label: string }[]; selected: string[];
  onChange: (ids: string[]) => void; disabled?: boolean; required?: boolean;
}) {
  const id = useId();
  return (
    <fieldset className="fieldset" aria-describedby={error ? `${id}-err` : undefined}>
      <legend className="field__label">
        {legend}{required && <span className="field__req" aria-hidden="true"> *</span>}
        {required && <span className="sr-only"> (obligatoire)</span>}
      </legend>
      {hint && <div className="field__hint">{hint}</div>}
      <div className="check-grid">
        {items.map((i, n) => (
          <Checkbox key={i.id} label={i.label} disabled={disabled} checked={selected.includes(i.id)} aria-invalid={error && n === 0 ? true : undefined}
            onChange={(e) => onChange(e.target.checked ? [...selected, i.id] : selected.filter((x) => x !== i.id))} />
        ))}
      </div>
      {error && <p className="field__error" id={`${id}-err`}>{error}</p>}
    </fieldset>
  );
}


/** Choix unique : cartes de sélection accessibles et espacées. */
export function RadioGroup({
  legend,
  options,
  value,
  onChange,
  error,
}: {
  legend: string;
  options: { value: string; label: string; hint?: string }[];
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const id = useId();

  return (
    <fieldset
      className="fieldset"
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend className="mb-3 text-sm font-semibold text-gray-900">
        {legend}
        <span className="ml-1 text-orange-600">*</span>
      </legend>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {options.map((option) => {
          const selected = value === option.value;

          return (
            <label
              key={option.value}
              className={`relative flex min-h-[88px] cursor-pointer items-center justify-between gap-4 rounded-xl border-2 p-4 transition-all duration-200 ${
                selected
                  ? 'border-emerald-600 bg-emerald-50 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-emerald-300 hover:bg-gray-50'
              }`}
            >
              <input
                type="radio"
                name={id}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="peer sr-only"
              />

              <span className="min-w-0 flex-1">
                <span
                  className={`block text-sm font-semibold ${
                    selected ? 'text-emerald-900' : 'text-gray-800'
                  }`}
                >
                  {option.label}
                </span>

                {option.hint && (
                  <span className="mt-1 block text-xs leading-relaxed text-gray-500">
                    {option.hint}
                  </span>
                )}
              </span>

              <span
                aria-hidden="true"
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                  selected
                    ? 'border-emerald-600'
                    : 'border-gray-300'
                }`}
              >
                {selected && (
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                )}
              </span>
            </label>
          );
        })}
      </div>

      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </fieldset>
  );
}


interface AreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> { label: string; hint?: ReactNode; error?: string }

/** Zone de texte : même libellé, aide et erreur reliés que les autres champs. */
export const TextAreaField = forwardRef<HTMLTextAreaElement, AreaProps>(function TextAreaField({ label, hint, error, required, rows = 6, ...rest }, ref) {
  const id = useId();
  const hintId = `${id}-hint`, errId = `${id}-err`;
  const describedBy = [hint ? hintId : '', error ? errId : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}{required && <span className="field__req" aria-hidden="true"> *</span>}
        {required && <span className="sr-only"> (obligatoire)</span>}
      </label>
      <textarea ref={ref} id={id} className="input textarea w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 hover:border-gray-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" rows={rows} required={required} aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...rest} />
      {hint && <div className="field__hint" id={hintId}>{hint}</div>}
      {error && <p className="field__error" id={errId}>{error}</p>}
    </div>
  );
});
