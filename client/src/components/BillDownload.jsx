import { useState } from 'react'
import { FiDownload, FiMail, FiFileText } from 'react-icons/fi'
import api from '../utils/api'

const BillDownload = ({ prediction, user }) => {
  const [loading, setLoading] = useState(false)
  const [emailLoading, setEmailLoading] = useState(false)
  const [message, setMessage] = useState('')

  const generateBillPDF = async () => {
    if (!user?.email) {
      setMessage('Email not found in your profile. Please update your email in Profile settings.')
      return
    }

    setLoading(true)
    setMessage('')
    
    try {
      setMessage(`Generating bill and sending to ${user.email}...`)
      
      // Call backend endpoint that does both: generates PDF and sends email
      // The backend will use the user's email from the database (req.user.email)
      const response = await api.post('/predictions/download-and-email-bill', {
        prediction
      })

      // Also download the PDF locally
      const pdfResponse = await api.post(
        '/predictions/generate-bill',
        { prediction },
        { responseType: 'blob' }
      )

      // Create blob and download
      const blob = new Blob([pdfResponse.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `electricity-bill-prediction-${new Date().toISOString().split('T')[0]}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)

      setMessage(`✅ Bill downloaded and sent to ${user.email} successfully!`)
      setTimeout(() => setMessage(''), 5000)
    } catch (error) {
      console.error('Download/Email error:', error)
      setMessage(error.response?.data?.message || 'Failed to download or send bill. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const sendBillEmail = async () => {
    if (!user?.email) {
      setMessage('Email not found. Please update your profile.')
      return
    }

    setEmailLoading(true)
    setMessage('')
    
    try {
      const response = await api.post('/predictions/send-bill-email', {
        prediction,
        email: user.email
      })

      setMessage('Bill sent to your email successfully!')
      setTimeout(() => setMessage(''), 3000)
    } catch (error) {
      console.error('Email error:', error)
      setMessage(error.response?.data?.message || 'Failed to send email. Please try again.')
    } finally {
      setEmailLoading(false)
    }
  }

  if (!prediction) return null

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4 flex items-center">
        <FiFileText className="mr-2" /> Bill Actions
      </h3>
      
      <div className="space-y-3">
        <button
          onClick={generateBillPDF}
          disabled={loading || !user?.email}
          className="w-full flex items-center justify-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Downloading & Sending...
            </>
          ) : (
            <>
              <FiDownload className="mr-2" />
              Download & Send to Email ({user?.email || 'No email'})
            </>
          )}
        </button>

        {!user?.email && (
          <p className="text-sm text-yellow-600 bg-yellow-50 p-2 rounded">
            ⚠️ Please update your email in Profile settings to receive bills via email.
          </p>
        )}

        {message && (
          <div className={`p-3 rounded-md ${
            message.includes('successfully') || message.includes('sent')
              ? 'bg-green-50 text-green-800'
              : 'bg-red-50 text-red-800'
          }`}>
            {message}
          </div>
        )}
      </div>
    </div>
  )
}

export default BillDownload

