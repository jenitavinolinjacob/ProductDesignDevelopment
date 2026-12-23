import { AlertCircle, RefreshCw } from 'lucide-react'
import { isRouteErrorResponse, useRouteError } from 'react-router-dom'

export function RouteError() {
  const error = useRouteError()
  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'An unexpected page error occurred.'

  return (
    <main className="route-error-page" role="alert">
      <div className="route-error-card">
        <span className="route-error-icon"><AlertCircle size={22} /></span>
        <p className="eyebrow">NEUROFLOW BIOSENSE</p>
        <h1>We could not open this page</h1>
        <p>{detail}</p>
        <button className="button button-primary" type="button" onClick={() => window.location.reload()}>
          <RefreshCw size={16} /> Reload page
        </button>
      </div>
    </main>
  )
}
