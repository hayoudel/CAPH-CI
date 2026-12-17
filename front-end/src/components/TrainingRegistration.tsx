import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../api';
import { trainingRegistrationSchema } from '../schemas/forms';
import { useZodForm } from './forms/useZodForm';
import { a11y, ApiErrorAlert, ErrorSummary, FieldError } from './forms/FormKit';

/** Inscription à une formation du cabinet (POST /public/consulting/trainings/:id/registrations). */
export default function TrainingRegistration({ trainingId }: { trainingId: string }) {
  const [ouvert, setOuvert] = useState(false);
  const { register, handleSubmit, formState: { errors, submitCount } } = useZodForm(trainingRegistrationSchema, { nomPrenoms: '', email: '', telephone: '', organisation: '', besoinsAccessibilite: '' });
  const mutation = useMutation({ mutationFn: (v: Parameters<typeof api.registerTraining>[1]) => api.registerTraining(trainingId, v) });
  const onSubmit = handleSubmit(v => mutation.mutateAsync(v).catch(() => undefined));

  if (mutation.isSuccess) {
    return <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-sm text-green-800" role="status">{mutation.data.message}</div>;
  }
  if (!ouvert) {
    return <button onClick={() => setOuvert(true)} className="w-full py-3 bg-green-700 text-white rounded-xl font-semibold hover:bg-green-800 transition-colors text-sm">S'inscrire à cette formation</button>;
  }
  const champs = [
    { id: 'nomPrenoms', label: 'Nom & Prénoms *', type: 'text', key: 'nomPrenoms' as const },
    { id: 'email-inscription', label: 'Email *', type: 'email', key: 'email' as const },
    { id: 'telephone-inscription', label: 'Téléphone', type: 'tel', key: 'telephone' as const },
    { id: 'organisation-inscription', label: 'Organisation', type: 'text', key: 'organisation' as const },
  ];
  return (
    <form onSubmit={onSubmit} noValidate className="p-5 rounded-xl border border-slate-200 space-y-3">
      <h3 className="font-bold text-slate-900 font-display">Inscription</h3>
      <ErrorSummary errors={errors} show={submitCount > 0} submitCount={submitCount} />
      {champs.map(f => (
        <div key={f.id}>
          <label htmlFor={f.id} className="block text-sm font-medium text-slate-700 mb-1">{f.label}</label>
          <input {...register(f.key)} {...a11y(errors, f.key, f.id)} type={f.type} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
          <FieldError errors={errors} name={f.key} id={f.id} />
        </div>
      ))}
      <div>
        <label htmlFor="besoins-inscription" className="block text-sm font-medium text-slate-700 mb-1">Besoins d'accessibilité</label>
        <textarea {...register('besoinsAccessibilite')} id="besoins-inscription" rows={2} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:border-blue-500 outline-none resize-none" />
      </div>
      <ApiErrorAlert message={mutation.error?.message} />
      <button type="submit" disabled={mutation.isPending} aria-busy={mutation.isPending} className="w-full py-2.5 bg-green-700 text-white rounded-lg font-semibold text-sm hover:bg-green-800 disabled:opacity-60">{mutation.isPending ? 'Envoi…' : 'Confirmer mon inscription'}</button>
    </form>
  );
}
