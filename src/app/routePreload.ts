const routeLoaders: Record<string, () => Promise<unknown>> = {
  '/dashboard': () => import('../features/dashboard/Dashboard'),
  '/garden': () => import('../features/garden/Garden'),
  '/garden/:plantId': () => import('../features/garden/PlantDetails'),
  '/compost': () => import('../features/compost/Compost'),
  '/compost/:batchId': () => import('../features/compost/CompostDetails'),
  '/plant-health': () => import('../features/plantdoc/PlantHealth'),
  '/biosense': () => import('../features/biosense/BioSenseAssistant'),
  '/research': () => import('../features/research/ResearchDashboard'),
}

const pendingPreloads = new Map<string, Promise<void>>()

export function preloadRoute(pathname: string): Promise<void> {
  const routeKey = pathname.startsWith('/garden/')
    ? '/garden/:plantId'
    : pathname.startsWith('/compost/')
      ? '/compost/:batchId'
      : pathname
  const load = routeLoaders[routeKey]
  if (!load) return Promise.resolve()

  const pending = pendingPreloads.get(routeKey)
  if (pending) return pending

  const preload = load()
    .then(() => undefined)
    .catch((error: unknown) => {
      pendingPreloads.delete(routeKey)
      throw error
    })
  pendingPreloads.set(routeKey, preload)
  return preload
}
