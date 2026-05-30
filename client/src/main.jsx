import React from 'react'
import ReactDOM from 'react-dom/client'

console.log('🚀 Main.jsx loaded!')

const rootElement = document.getElementById('root')
if (!rootElement) {
  console.error('❌ Root element not found!')
  document.body.innerHTML = '<h1 style="color: red; padding: 20px;">ERROR: Root element not found!</h1>'
} else {
  console.log('✅ Root element found')
  
  // Try to load the app with error handling
  Promise.all([
    import('./App.jsx'),
    import('./index.css')
  ]).then(([{ default: App }]) => {
    console.log('✅ All imports successful, rendering app...')
    ReactDOM.createRoot(rootElement).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    )
    console.log('✅ React app mounted successfully!')
  }).catch((error) => {
    console.error('❌ Error loading app:', error)
    ReactDOM.createRoot(rootElement).render(
      <div style={{ padding: '20px', fontFamily: 'Arial', color: 'red' }}>
        <h1>❌ Error Loading App</h1>
        <p><strong>Error:</strong> {error.message}</p>
        <pre style={{ background: '#f5f5f5', padding: '10px', overflow: 'auto' }}>
          {error.stack || error.toString()}
        </pre>
        <p style={{ marginTop: '20px', color: '#666' }}>
          Check the browser console (F12) for more details.
        </p>
      </div>
    )
  })
}

