// Simple test component
import React from 'react'

export default function TestSimple() {
  return (
    <div style={{ padding: '50px', fontFamily: 'Arial', backgroundColor: '#f0f0f0' }}>
      <h1 style={{ color: 'green', fontSize: '32px' }}>✅ React is Working!</h1>
      <p style={{ fontSize: '18px' }}>If you see this, React loaded successfully.</p>
      <p style={{ color: '#666' }}>Now we can debug why the main app isn't showing.</p>
    </div>
  )
}

