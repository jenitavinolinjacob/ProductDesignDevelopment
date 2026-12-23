import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { MaterialCategory } from '../../types'

const schema = z.object({
  material: z.string().min(1, 'Enter an ingredient.'),
  category: z.enum(['green', 'brown']),
  quantity: z.coerce.number().positive('Quantity must be greater than zero.'),
  unit: z.string().min(1, 'Choose a unit.'),
})
type FormValues = z.output<typeof schema>
type FormInput = z.input<typeof schema>

export function FeedstockLogger({ onSave }: { onSave: (values: FormValues) => Promise<boolean> }) {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { category: 'green', unit: 'handfuls' },
  })
  async function submit(values: FormValues) {
    if (await onSave(values)) {
      reset({ category: 'green', unit: 'handfuls', material: '', quantity: undefined })
    }
  }
  return (
    <form className="inline-form" onSubmit={handleSubmit(submit)} noValidate>
      <h3>Log organic material</h3>
      <div className="form-grid">
        <label className="field"><span>Ingredient</span><input placeholder="Coffee grounds, dry leaves…" {...register('material')} />{errors.material && <small className="field-error">{errors.material.message}</small>}</label>
        <label className="field"><span>Type</span><select {...register('category')}><option value="green">Green · nitrogen-rich</option><option value="brown">Brown · carbon-rich</option></select></label>
        <label className="field"><span>Quantity</span><input type="number" step="any" min="0" {...register('quantity')} />{errors.quantity && <small className="field-error">{errors.quantity.message}</small>}</label>
        <label className="field"><span>Unit</span><select {...register('unit')}><option>handfuls</option><option>cups</option><option>litres</option><option>kg</option><option>items</option></select></label>
      </div>
      <div className="form-actions"><button className="button button-primary" disabled={isSubmitting}>{isSubmitting ? 'Logging…' : 'Log ingredient'}</button></div>
    </form>
  )
}

export type FeedstockFormValues = Omit<FormValues, 'category'> & { category: MaterialCategory }
