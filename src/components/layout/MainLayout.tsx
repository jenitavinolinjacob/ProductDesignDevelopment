import { useState, type SyntheticEvent } from 'react'
import { Outlet } from 'react-router-dom'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
import { MobileNavigation } from './MobileNavigation'
import { preloadRoute } from '../../app/routePreload'

export function MainLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

  function preloadLink(event: SyntheticEvent<HTMLDivElement>) {
    if (!(event.target instanceof Element)) return
    const anchor = event.target.closest<HTMLAnchorElement>('a[href]')
    if (!anchor) return

    const url = new URL(anchor.href)
    if (url.origin !== window.location.origin) return

    void preloadRoute(url.pathname).catch((error: unknown) => {
      console.error(`Unable to preload workspace section "${url.pathname}"`, error)
    })
  }

  return (
    <div
      className="app-shell"
      onPointerOver={preloadLink}
      onFocusCapture={preloadLink}
      onTouchStartCapture={preloadLink}
    >
      <Sidebar />
      <div className="main-column">
        <Header onMenuClick={() => setMenuOpen(true)} />
        <main className="content"><Outlet /></main>
      </div>
      <MobileNavigation open={menuOpen} onClose={() => setMenuOpen(false)} />
    </div>
  )
}
