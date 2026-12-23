import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { PlantRecord } from '../../types'

const schema = z.object({
  name: z.string().min(1, 'Enter a plant name.'),
  species: z.string().min(1, 'Enter a species.'),
  plantedAt: z.string().min(1, 'Choose a planting date.'),
  location: z.string().optional(),
  wateringFrequency: z.string().optional(),
  growingConditions: z.string().optional(),
})
export type PlantFormValues = z.infer<typeof schema>

export function PlantForm({
  initialValues,
  onSave,
  onCancel,
}: {
  initialValues?: PlantRecord
  onSave: (values: PlantFormValues, photo?: File) => Promise<void>
  onCancel: () => void
}) {
  const [photo, setPhoto] = useState<File>()
  const [preview, setPreview] = useState(initialValues?.photoUrl ?? '')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<PlantFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initialValues ? {
      name: initialValues.name,
      species: initialValues.species,
      plantedAt: initialValues.plantedAt,
      location: initialValues.location,
      wateringFrequency: initialValues.wateringFrequency,
      growingConditions: initialValues.growingConditions,
    } : { plantedAt: new Date().toISOString().slice(0, 10) },
  })

  useEffect(() => {
    if (!photo) return
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  return (
    <form className="form-card" onSubmit={handleSubmit((values) => onSave(values, photo))} noValidate>
      <div className="form-heading">
        <h2>{initialValues ? 'Edit plant' : 'Add a plant'}</h2>
        <button type="button" className="icon-button" onClick={onCancel} aria-label="Close form"><X size={18} /></button>
      </div>
      <div className="form-grid">
        <label className="field"><span>Plant name</span><input placeholder="e.g. Window basil" {...register('name')} />{errors.name && <small className="field-error">{errors.name.message}</small>}</label>
        <label className="field"><span>Species</span><input placeholder="e.g. Ocimum basilicum" {...register('species')} />{errors.species && <small className="field-error">{errors.species.message}</small>}</label>
        <label className="field"><span>Planting date</span><input type="date" {...register('plantedAt')} />{errors.plantedAt && <small className="field-error">{errors.plantedAt.message}</small>}</label>
        <label className="field"><span>Garden location</span><input placeholder="Raised bed, balcony…" {...register('location')} /></label>
        <label className="field"><span>Watering routine</span><input placeholder="e.g. Every 3 days" {...register('wateringFrequency')} /></label>
        <label className="field"><span>Growing conditions</span><input placeholder="Light, soil, notes…" {...register('growingConditions')} /></label>
      </div>
      <label className="photo-upload">
        {preview ? <img src={preview} alt="Selected plant preview" /> : <ImagePlus size={19} />}
        <span>{preview ? 'Change plant photo' : 'Choose a plant photo (optional)'}</span>
        <input type="file" accept="image/*" onChange={(event) => setPhoto(event.target.files?.[0])} />
      </label>
      <div className="form-actions">
        <button type="button" className="button button-quiet" onClick={onCancel}>Cancel</button>
        <button className="button button-primary" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : initialValues ? 'Save changes' : 'Add plant'}</button>
      </div>
    </form>
  )
}
