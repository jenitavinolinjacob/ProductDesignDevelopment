import { LogOut, Menu, Sprout } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useState } from 'react'
import { ErrorMessage } from '../common/ErrorMessage'

export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const { user } = useAuth()
  const [error, setError] = useState('')

  async function handleLogout() {
    try {
      const { logout } = await import('../../features/auth/authService')
      await logout()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to sign out.')
    }
  }

  return (
    <header className="topbar">
      <button className="icon-button mobile-menu" type="button" onClick={onMenuClick} aria-label="Open menu">
        <Menu size={21} />
      </button>
      <div className="searchbox workspace-note">
        <Sprout size={17} aria-hidden="true" />
        <span>Connecting Biology, Nature and Intelligent Insights.</span>
      </div>
      <div className="topbar-right">
        <div className="avatar" aria-label={user?.displayName || user?.email || 'User'}>
          {(user?.displayName || user?.email || 'G').slice(0, 1).toUpperCase()}
        </div>
        <button className="icon-button" type="button" onClick={handleLogout} aria-label="Sign out" title="Sign out">
          <LogOut size={18} />
        </button>
      </div>
      {error && <div className="header-error"><ErrorMessage message={error} /></div>}
    </header>
  )
}
