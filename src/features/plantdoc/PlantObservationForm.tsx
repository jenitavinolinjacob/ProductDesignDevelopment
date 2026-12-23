import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

const schema = z.object({
  plantId: z.string().min(1, 'Choose a plant.'),
  observedAt: z.string().min(1, 'Choose an observation date.'),
  leafColour: z.string().min(1, 'Describe the leaf colour.'),
  symptoms: z.string().min(1, 'Describe what you observed.'),
  heightCm: z.union([z.literal(''), z.coerce.number().positive()]).optional(),
  notes: z.string().optional(),
})
type FormValues = z.infer<typeof schema>
type FormInput = z.input<typeof schema>

export function PlantObservationForm({
  plants,
  onSave,
}: {
  plants: Array<{ id: string; name: string }>
  onSave: (values: FormValues, photo?: File) => Promise<void>
}) {
  const [photo, setPhoto] = useState<File>()
  const [photoPreview, setPhotoPreview] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { observedAt: new Date().toISOString().slice(0, 10), leafColour: 'Green' },
  })
  useEffect(() => {
    if (!photo) {
      setPhotoPreview('')
      return
    }
    const previewUrl = URL.createObjectURL(photo)
    setPhotoPreview(previewUrl)
    return () => URL.revokeObjectURL(previewUrl)
  }, [photo])
  return (
    <form className="form-card" onSubmit={handleSubmit((values) => onSave(values, photo))} noValidate>
      <h2>Record an observation</h2>
      <div className="form-grid">
        <label className="field"><span>Plant</span><select {...register('plantId')}><option value="">Select a plant…</option>{plants.map((plant) => <option value={plant.id} key={plant.id}>{plant.name}</option>)}</select>{errors.plantId && <small className="field-error">{errors.plantId.message}</small>}</label>
        <label className="field"><span>Observed on</span><input type="date" {...register('observedAt')} />{errors.observedAt && <small className="field-error">{errors.observedAt.message}</small>}</label>
        <label className="field"><span>Leaf colour</span><input placeholder="Green, pale, yellowing…" {...register('leafColour')} />{errors.leafColour && <small className="field-error">{errors.leafColour.message}</small>}</label>
        <label className="field"><span>Height (cm, optional)</span><input type="number" min="0" step="any" {...register('heightCm')} /></label>
        <label className="field field-wide"><span>Visible symptoms or changes</span><textarea rows={3} placeholder="Describe what you can see without diagnosing the cause…" {...register('symptoms')} />{errors.symptoms && <small className="field-error">{errors.symptoms.message}</small>}</label>
        <label className="field field-wide"><span>Additional notes</span><textarea rows={2} placeholder="Recent watering, weather, or growing conditions…" {...register('notes')} /></label>
      </div>
      <label className="photo-upload"><ImagePlus size={18} /><span>{photo?.name || 'Attach a photo for your own records'}</span><input type="file" accept="image/*" onChange={(event) => setPhoto(event.target.files?.[0])} /></label>
      {photoPreview && <img className="observation-preview" src={photoPreview} alt="Observation preview" />}
      <p className="form-help">Observations support tracking only; they are not an automatic disease diagnosis.</p>
      <div className="form-actions"><button className="button button-primary" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Save observation'}</button></div>
    </form>
  )
}
