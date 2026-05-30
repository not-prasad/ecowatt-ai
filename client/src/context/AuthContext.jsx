import { createContext, useState, useEffect } from 'react'
import axios from 'axios'
import { requestForToken, onMessageListener, removeToken } from '../utils/firebase'

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [token, setToken] = useState(localStorage.getItem('token'))

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
  
  console.log('AuthProvider initialized', { hasToken: !!token, loading })

  // Exposed so the UI can call it on a user click (required by browsers for permission prompt)
  const setupFCM = async () => {
    if (!user) return
    try {
      // Check existing permission state first — don't blindly call requestPermission()
      const currentPermission = Notification.permission
      if (currentPermission === 'denied') {
        console.warn('[FCM ERROR] Notifications are blocked in browser settings. Open browser settings → Notifications → Allow localhost:3000.')
        return
      }

      console.log('[FCM INIT] Setting up FCM for user:', user._id, '| permission:', currentPermission)
      const fcmToken = await requestForToken()
      if (fcmToken) {
        // 3. Duplicate Token Prevention
        const cachedToken = localStorage.getItem('fcmToken')
        if (cachedToken !== fcmToken) {
          console.log('[FCM TOKEN] New or updated token detected, registering with backend...')
          await axios.post(`${API_URL}/auth/fcm-token`, { fcmToken })
          localStorage.setItem('fcmToken', fcmToken)
          console.log('[FCM TOKEN] ✅ Token registered successfully!')
        } else {
          console.log('[FCM TOKEN] Token unchanged, skipped backend registration.')
        }
      } else {
        console.warn('[FCM FALLBACK] No token received. WebSocket alerts are still active as fallback.')
      }

      // 5. Add Foreground Notification Handling
      if (typeof onMessageListener === 'function') {
        const listenerPromise = onMessageListener()
        if (listenerPromise && typeof listenerPromise.then === 'function') {
          listenerPromise.then((payload) => {
            console.log('[FCM TOKEN] Foreground message:', payload)
            // Show native notification if app is in foreground
            if (window.Notification && Notification.permission === 'granted') {
              try {
                new Notification(payload.notification?.title || 'EcoWatt Alert', {
                  body: payload.notification?.body || 'You have a new alert',
                  icon: '/vite.svg',
                  badge: '/vite.svg'
                })
              } catch(e) {
                console.warn('[FCM ERROR] Failed to show foreground notification', e)
              }
            }
            // Re-register listener for the next message
            setupFCM()
          }).catch(err => console.warn('[FCM ERROR] Message listener error:', err))
        }
      }
    } catch (err) {
      console.error('[FCM ERROR] Setup failed:', err.message)
    }
  }

  // Auto-setup FCM only if permission already granted (no user gesture needed)
  // If permission is 'default'/'prompt', the UI should call setupFCM() on a click
  useEffect(() => {
    if (user && Notification.permission === 'granted') {
      setupFCM()
    } else if (user && Notification.permission === 'default') {
      console.log('[FCM INIT] Notification permission not yet granted. Click the bell icon to enable push alerts.')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  // Set axios default header
  useEffect(() => {
    const initAuth = async () => {
      console.log('Initializing auth...', { hasToken: !!token })
      if (token) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
        await fetchUser()
      } else {
        console.log('No token found, setting loading to false')
        setLoading(false)
      }
    }
    initAuth()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API_URL}/auth/me`, { timeout: 5000 })
      setUser(response.data.data)
    } catch (error) {
      console.error('Error fetching user:', error)
      // If backend is not available, just clear token and show login
      if (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK') {
        console.warn('Backend server not available')
      }
      logout()
    } finally {
      setLoading(false)
    }
  }

  const login = async (email, password) => {
    try {
      console.log('Attempting login...', { email, API_URL })
      const response = await axios.post(`${API_URL}/auth/login`, {
        email,
        password
      }, {
        timeout: 10000 // 10 second timeout
      })
      console.log('Login response:', response.data)
      
      // Server returns: { success: true, data: { token, ...userData } }
      const { data } = response.data
      const newToken = data.token || data._token || response.data.token
      
      if (!newToken) {
        console.error('No token in response:', response.data)
        return {
          success: false,
          message: 'Login failed: No token received'
        }
      }
      
      setToken(newToken)
      setUser(data)
      localStorage.setItem('token', newToken)
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
      console.log('Login successful!')
      return { success: true }
    } catch (error) {
      console.error('Login error:', error)
      
      // Better error messages
      if (error.code === 'ERR_NETWORK' || error.message.includes('Network Error')) {
        return {
          success: false,
          message: `Cannot connect to server. Please make sure the backend is running on ${API_URL}. Check if the server is started with 'npm start' in the server folder.`
        }
      }
      
      if (error.code === 'ECONNABORTED') {
        return {
          success: false,
          message: 'Request timeout. Server is taking too long to respond.'
        }
      }
      
      if (error.response) {
        // Server responded with error status
        return {
          success: false,
          message: error.response.data?.message || `Server error: ${error.response.status}`
        }
      }
      
      return {
        success: false,
        message: error.message || 'Login failed. Please try again.'
      }
    }
  }

  const register = async (userData) => {
    try {
      const response = await axios.post(`${API_URL}/auth/register`, userData)
      const { data } = response.data
      const newToken = data.token
      setToken(newToken)
      setUser(data)
      localStorage.setItem('token', newToken)
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
      return { success: true }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed'
      }
    }
  }

  const logout = async () => {
    // 9. Add Cleanup Logic
    try {
      await removeToken()
      localStorage.removeItem('fcmToken')
    } catch (err) {
      console.warn('[FCM ERROR] Failed to clean up token on logout:', err)
    }

    setUser(null)
    setToken(null)
    localStorage.removeItem('token')
    delete axios.defaults.headers.common['Authorization']
  }

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    fetchUser,
    setupFCM  // expose so any component can trigger it on a real user click
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthContext

