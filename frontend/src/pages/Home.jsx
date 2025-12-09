import { useState } from 'react'
import axios from 'axios'
import '../App.css'

function Home() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    if (!selectedFile) return
    
    setFile(selectedFile)
    setPreview(URL.createObjectURL(selectedFile))
    setResult(null)
    setError(null)
  }

  const handlePredict = async () => {
    if (!file) return

    setLoading(true)
    setError(null)
    
    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await axios.post('http://127.0.0.1:8000/predict', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      setResult(response.data)
    } catch (err) {
      console.error(err)
      setError("Failed to predict. Ensure backend is running.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <div className="card">
        <h1>Eyegazer - Image Upload</h1>
        <p className="subtitle">Engagement Prediction AI</p>
        
        <div className="upload-section">
          <input 
            type="file" 
            accept="image/*" 
            onChange={handleFileChange} 
            id="file-upload" 
            className="file-input"
          />
          <label htmlFor="file-upload" className="file-label">
            {file ? "Change Image" : "Upload Image"}
          </label>
        </div>

        {preview && (
          <div className="preview-container">
            <img src={preview} alt="Upload preview" className="preview-image" />
          </div>
        )}

        <button 
          onClick={handlePredict} 
          disabled={!file || loading}
          className="predict-btn"
        >
          {loading ? "Analyzing..." : "Predict Engagement"}
        </button>

        {error && <div className="error">{error}</div>}

        {result && (
          <div className="result-section">
            <div className={`prediction-badge ${result.predicted_class}`}>
              {result.predicted_class.replace('_', ' ').toUpperCase()}
            </div>
            <div className="confidence">
              Confidence: {result.confidence_score.toFixed(2)}%
            </div>
            
            <div className="probabilities">
              <h3>Probabilities</h3>
              {Object.entries(result.probabilities).map(([key, val]) => (
                <div key={key} className="prob-row">
                  <span>{key}</span>
                  <div className="prob-bar-bg">
                    <div 
                      className="prob-bar-fill" 
                      style={{width: `${val * 100}%`}}
                    ></div>
                  </div>
                  <span>{(val * 100).toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Home
