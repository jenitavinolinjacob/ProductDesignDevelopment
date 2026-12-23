import { zodResolver } from '@hookform/resolvers/zod'
import { X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

const schema = z.object({
  name: z.string().min(1, 'Enter a batch name.'),
  startedAt: z.string().min(1, 'Choose a start date.'),
  notes: z.string().optional(),
})
export type CompostFormValues = z.infer<typeof schema>

export function CompostForm({
  onSave,
  onCancel,
}: {
  onSave: (values: CompostFormValues) => Promise<void>
  onCancel: () => void
}) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<CompostFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { startedAt: new Date().toISOString().slice(0, 10) },
  })
  return (
    <form className="form-card" onSubmit={handleSubmit(onSave)} noValidate>
      <div className="form-heading"><h2>Start a compost batch</h2><button type="button" className="icon-button" onClick={onCancel} aria-label="Close form"><X size={18} /></button></div>
      <div className="form-grid">
        <label className="field"><span>Batch name</span><input placeholder="e.g. Backyard tumbler" {...register('name')} />{errors.name && <small className="field-error">{errors.name.message}</small>}</label>
        <label className="field"><span>Start date</span><input type="date" {...register('startedAt')} />{errors.startedAt && <small className="field-error">{errors.startedAt.message}</small>}</label>
        <label className="field field-wide"><span>Starting notes</span><textarea rows={3} placeholder="What are you composting? What would you like to track?" {...register('notes')} /></label>
      </div>
      <div className="form-actions"><button type="button" className="button button-quiet" onClick={onCancel}>Cancel</button><button type="submit" className="button button-primary" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Create batch'}</button></div>
    </form>
  )
}
