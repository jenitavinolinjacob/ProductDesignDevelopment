import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

const schema = z.object({
  title: z.string().min(1, 'Enter an experiment name.'),
  question: z.string().min(5, 'Describe a question to investigate.'),
  hypothesis: z.string().optional(),
  startedAt: z.string().min(1, 'Choose a start date.'),
})
export type ExperimentFormValues = z.infer<typeof schema>

export function ExperimentBuilder({ onSave }: { onSave: (values: ExperimentFormValues) => Promise<boolean> }) {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ExperimentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { startedAt: new Date().toISOString().slice(0, 10) },
  })
  async function submit(values: ExperimentFormValues) {
    if (await onSave(values)) {
      reset({ startedAt: new Date().toISOString().slice(0, 10), title: '', question: '', hypothesis: '' })
    }
  }
  return (
    <form className="inline-form experiment-form" onSubmit={handleSubmit(submit)} noValidate>
      <h2>Design a small experiment</h2>
      <p className="muted">Record a question and hypothesis. Observational patterns do not establish causation.</p>
      <div className="form-grid">
        <label className="field"><span>Experiment title</span><input placeholder="e.g. Mulch depth notes" {...register('title')} />{errors.title && <small className="field-error">{errors.title.message}</small>}</label>
        <label className="field"><span>Start date</span><input type="date" {...register('startedAt')} /></label>
        <label className="field field-wide"><span>Research question</span><textarea rows={2} placeholder="What are you trying to observe?" {...register('question')} />{errors.question && <small className="field-error">{errors.question.message}</small>}</label>
        <label className="field field-wide"><span>Hypothesis (optional)</span><textarea rows={2} placeholder="What do you expect to observe?" {...register('hypothesis')} /></label>
      </div>
      <div className="form-actions"><button className="button button-primary" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Create experiment'}</button></div>
    </form>
  )
}
