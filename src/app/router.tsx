import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'
import { MainLayout } from '../components/layout/MainLayout'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { RouteError } from './RouteError'

const Login = lazy(() => import('../features/auth/Login').then((module) => ({ default: module.Login })))
const Register = lazy(() => import('../features/auth/Register').then((module) => ({ default: module.Register })))
const Dashboard = lazy(() => import('../features/dashboard/Dashboard').then((module) => ({ default: module.Dashboard })))
const Garden = lazy(() => import('../features/garden/Garden').then((module) => ({ default: module.Garden })))
const PlantDetails = lazy(() => import('../features/garden/PlantDetails').then((module) => ({ default: module.PlantDetails })))
const Compost = lazy(() => import('../features/compost/Compost').then((module) => ({ default: module.Compost })))
const CompostDetails = lazy(() => import('../features/compost/CompostDetails').then((module) => ({ default: module.CompostDetails })))
const PlantHealth = lazy(() => import('../features/plantdoc/PlantHealth').then((module) => ({ default: module.PlantHealth })))
const BioSenseAssistant = lazy(() => import('../features/biosense/BioSenseAssistant').then((module) => ({ default: module.BioSenseAssistant })))
const ResearchDashboard = lazy(() => import('../features/research/ResearchDashboard').then((module) => ({ default: module.ResearchDashboard })))

function suspense(element: ReactNode) {
  return <Suspense fallback={<LoadingSpinner label="Opening workspace…" />}>{element}</Suspense>
}

export const router = createBrowserRouter([
  { path: '/login', element: suspense(<Login />), errorElement: <RouteError /> },
  { path: '/register', element: suspense(<Register />), errorElement: <RouteError /> },
  {
    element: <ProtectedRoute />,
    errorElement: <RouteError />,
    children: [
      {
        element: <MainLayout />,
        children: [
          { path: '/', element: <Navigate to="/dashboard" replace /> },
          { path: '/dashboard', element: suspense(<Dashboard />) },
          { path: '/garden', element: suspense(<Garden />) },
          { path: '/garden/:plantId', element: suspense(<PlantDetails />) },
          { path: '/compost', element: suspense(<Compost />) },
          { path: '/compost/:batchId', element: suspense(<CompostDetails />) },
          { path: '/plant-health', element: suspense(<PlantHealth />) },
          { path: '/biosense', element: suspense(<BioSenseAssistant />) },
          { path: '/research', element: suspense(<ResearchDashboard />) },
        ],
      },
    ],
  },
])
