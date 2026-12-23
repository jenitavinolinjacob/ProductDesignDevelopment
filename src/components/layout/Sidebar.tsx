import {
  Activity,
  Bot,
  FlaskConical,
  House,
  Leaf,
  Sprout,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navigation = [
  { to: '/dashboard', label: 'Overview', icon: House },
  { to: '/garden', label: 'My garden', icon: Sprout },
  { to: '/compost', label: 'Compost', icon: Leaf },
  { to: '/plant-health', label: 'Plant observations', icon: Activity },
  { to: '/biosense', label: 'BioSense assistant', icon: Bot },
  { to: '/research', label: 'Research lab', icon: FlaskConical },
]

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <aside className="sidebar">
      <NavLink to="/dashboard" className="brand" onClick={onNavigate}>
        <span className="brand-mark"><Sprout size={21} /></span>
        <span className="brand-name">NEUROFLOW<br /><b>BIOSENSE</b></span>
      </NavLink>
      <p className="nav-label">WORKSPACE</p>
      <nav className="side-nav" aria-label="Main navigation">
        {navigation.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <span className="status-dot" />
        <span>Growing with purpose</span>
      </div>
    </aside>
  )
}
