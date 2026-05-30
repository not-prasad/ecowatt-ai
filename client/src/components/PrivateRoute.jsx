import { Navigate } from 'react-router-dom'
import { useContext } from 'react'
import AuthContext from '../context/AuthContext'

const PrivateRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext)
  
  console.log('PrivateRoute render', { hasUser: !!user, loading })

  if (loading) {
    console.log('Showing loading spinner...')
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        <p className="ml-4 text-gray-600">Loading...</p>
      </div>
    )
  }

  if (!user) {
    console.log('PrivateRoute: no user found, redirecting to login')
    return <Navigate to="/login" replace />
  }

  return children
}

export default PrivateRoute

