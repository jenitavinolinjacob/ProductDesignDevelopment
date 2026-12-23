import { X } from 'lucide-react'
import { Sidebar } from './Sidebar'

export function MobileNavigation({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  if (!open) return null
  return (
    <div className="mobile-nav-backdrop" onClick={onClose}>
      <div className="mobile-nav-panel" onClick={(event) => event.stopPropagation()}>
        <button className="icon-button mobile-close" onClick={onClose} aria-label="Close menu">
          <X size={20} />
        </button>
        <Sidebar onNavigate={onClose} />
      </div>
    </div>
  )
}
