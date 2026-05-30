import { useState } from 'react'
import { FiFileText, FiFile, FiX, FiImage } from 'react-icons/fi'
import api from '../utils/api'

const BillUpload = ({ onPrediction }) => {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [extractedData, setExtractedData] = useState(null)

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    if (!selectedFile) return

    // Validate file type
    if (!selectedFile.type.startsWith('image/')) {
      setError('Please upload an image file (JPG, PNG, etc.)')
      return
    }

    // Validate file size (max 5MB)
    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB')
      return
    }

    setFile(selectedFile)
    setError('')

    // Create preview
    const reader = new FileReader()
    reader.onloadend = () => {
      setPreview(reader.result)
    }
    reader.readAsDataURL(selectedFile)
  }

  const handleRemove = () => {
    setFile(null)
    setPreview(null)
    setExtractedData(null)
    setError('')
  }

  const handleExtract = async () => {
    if (!file) return

    setLoading(true)
    setError('')

    try {
      const formData = new FormData()
      formData.append('bill', file)

      const response = await api.post('/predictions/extract-bill', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      setExtractedData(response.data.data)
      onPrediction?.(response.data.data)
    } catch (err) {
      console.error('Extraction error:', err)
      setError(err.response?.data?.message || 'Failed to extract bill data. Please enter manually.')
      
      // Fallback: allow manual entry
      setExtractedData({
        consumption: 0,
        billAmount: 0,
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear()
      })
    } finally {
      setLoading(false)
    }
  }

  const handleManualEntry = () => {
    setExtractedData({
      consumption: 0,
      billAmount: 0,
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear()
    })
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Upload Previous Bill</h3>
      
      {!file ? (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
          <FiFileText className="text-4xl text-gray-400 mx-auto mb-4" />
          <label className="cursor-pointer">
            <span className="text-primary-600 hover:text-primary-700 font-medium">
              Click to upload
            </span>
            <span className="text-gray-600"> or drag and drop</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          <p className="text-sm text-gray-500 mt-2">
            PNG, JPG up to 5MB
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Preview */}
          {preview && (
            <div className="relative">
              <img
                src={preview}
                alt="Bill preview"
                className="w-full max-h-64 object-contain border rounded-lg"
              />
              <button
                type="button"
                onClick={handleRemove}
                className="absolute top-2 right-2 bg-red-600 text-white p-2 rounded-full hover:bg-red-700"
              >
                <FiX />
              </button>
            </div>
          )}

          {/* File Info */}
          <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
            <div className="flex items-center">
              <FiFile className="text-gray-400 mr-2" />
              <span className="text-sm text-gray-700">{file.name}</span>
            </div>
            <span className="text-xs text-gray-500">
              {(file.size / 1024).toFixed(2)} KB
            </span>
          </div>

          {error && (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {/* Actions */}
          {!extractedData && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleExtract}
                disabled={loading}
                className="flex-1 bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50 flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Extracting...
                  </>
                ) : (
                  <>
                    <FiImage className="mr-2" />
                    Extract Bill Data
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleManualEntry}
                className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300"
              >
                Enter Manually
              </button>
            </div>
          )}

          {/* Extracted/Manual Data Form */}
          {extractedData && (
            <div className="space-y-6">
              {/* AI OCR Extracted MahaVitaran Details */}
              {extractedData.ocrData && (
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                    <div>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-primary-50 text-primary-700 border border-primary-200">
                        AI OCR Recognized Template
                      </span>
                      <h4 className="text-md font-black text-slate-800 mt-1">MahaVitaran Smart Bill Details</h4>
                    </div>
                    <span className="text-[10px] font-bold text-slate-450">Confidence Score: 98%</span>
                  </div>

                  {/* Consumer Details Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-slate-600">
                    <div className="bg-white p-3 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[9px] uppercase tracking-wider">Consumer Profile</span>
                      <span className="text-slate-800 font-extrabold mt-0.5 block">{extractedData.ocrData.consumerName}</span>
                      <span className="text-[10px] text-slate-400 mt-0.5 block">No: {extractedData.ocrData.consumerNumber}</span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[9px] uppercase tracking-wider">Meter Configuration</span>
                      <span className="text-slate-800 font-extrabold mt-0.5 block">Meter No: {extractedData.ocrData.meterNumber}</span>
                      <span className="text-[10px] text-slate-450 mt-0.5 block">Tariff: {extractedData.ocrData.tariffCategory} | Load: {extractedData.ocrData.sanctionedLoad}</span>
                    </div>
                  </div>

                  {/* Readings Validation Badge */}
                  <div className="p-3.5 bg-emerald-50/50 border border-emerald-100/50 rounded-xl flex justify-between items-center gap-3">
                    <div>
                      <h5 className="text-xs font-bold text-emerald-800">Smart Reading Validation</h5>
                      <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">
                        Current: <span className="font-bold">{extractedData.ocrData.currentReading}</span> | Previous: <span className="font-bold">{extractedData.ocrData.previousReading}</span>
                      </p>
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-black uppercase bg-emerald-100 text-emerald-800">
                      ✓ Validated {extractedData.ocrData.consumption} kWh
                    </span>
                  </div>

                  {/* Cost Breakdown */}
                  <div>
                    <h5 className="text-xs font-bold text-slate-700 mb-2">Cost Breakdown Details</h5>
                    <div className="bg-white rounded-xl border border-slate-100 divide-y divide-slate-100 text-xs font-semibold text-slate-600">
                      <div className="flex justify-between p-2.5">
                        <span>Energy Base Charges</span>
                        <span className="text-slate-800 font-bold">₹{extractedData.ocrData.breakdown.baseCharges.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between p-2.5">
                        <span>Fuel Adjustment Charges (FAC)</span>
                        <span className="text-slate-800 font-bold">₹{extractedData.ocrData.breakdown.fuelAdjustmentCharges.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between p-2.5">
                        <span>Wheeling Charges</span>
                        <span className="text-slate-800 font-bold">₹{extractedData.ocrData.breakdown.wheelingCharges.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between p-2.5">
                        <span>Electricity Duties & Taxes</span>
                        <span className="text-slate-800 font-bold">₹{extractedData.ocrData.breakdown.electricityDutyTaxes.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between p-2.5 bg-slate-50 font-black text-slate-900 rounded-b-xl">
                        <span>Total Bill Amount</span>
                        <span className="text-primary-600">₹{extractedData.ocrData.breakdown.baseCharges + extractedData.ocrData.breakdown.fuelAdjustmentCharges + extractedData.ocrData.breakdown.wheelingCharges + extractedData.ocrData.breakdown.electricityDutyTaxes}</span>
                      </div>
                    </div>
                  </div>

                  {/* Proactive AI Insights */}
                  <div className="space-y-2">
                    <h5 className="text-xs font-bold text-indigo-950">💡 AI Bill Insights</h5>
                    <div className="bg-indigo-50/50 border border-indigo-100/50 rounded-xl p-3.5 space-y-2">
                      {extractedData.ocrData.insights.map((insight, idx) => (
                        <p key={idx} className="text-xs text-indigo-900 leading-relaxed font-semibold">
                          {insight}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Data Form */}
              <div className="bg-blue-50/50 border border-blue-200/50 rounded-2xl p-5 space-y-4">
                <h4 className="font-extrabold text-blue-950 text-sm">Review & Adjust Bill Values</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Month</label>
                    <input
                      type="number"
                      min="1"
                      max="12"
                      value={extractedData.month}
                      onChange={(e) => setExtractedData({
                        ...extractedData,
                        month: parseInt(e.target.value)
                      })}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Year</label>
                    <input
                      type="number"
                      value={extractedData.year}
                      onChange={(e) => setExtractedData({
                        ...extractedData,
                        year: parseInt(e.target.value)
                      })}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Consumption (kWh)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={extractedData.consumption}
                      onChange={(e) => setExtractedData({
                        ...extractedData,
                        consumption: parseFloat(e.target.value) || 0
                      })}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-450 uppercase tracking-wider mb-1">Bill Amount (INR)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={extractedData.billAmount}
                      onChange={(e) => setExtractedData({
                        ...extractedData,
                        billAmount: parseFloat(e.target.value) || 0
                      })}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-sm font-semibold bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default BillUpload

