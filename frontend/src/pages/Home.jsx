import { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import '../App.css'

function Home() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [isCameraOpen, setIsCameraOpen] = useState(false)

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    if (!selectedFile) return
    
    setFile(selectedFile)
    setPreview(URL.createObjectURL(selectedFile))
    setResult(null)
    setError(null)
  }

  const startCamera = async () => {
    try {
      setResult(null)
      setError(null)
      setFile(null)
      setPreview(null)
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      streamRef.current = stream
      setIsCameraOpen(true)
    } catch (err) {
      console.error("Error accessing camera:", err)
      setError("Could not access camera. Please ensure you have granted permission.")
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setIsCameraOpen(false)
  }

  // Attach stream to video element when it becomes available
  useEffect(() => {
    if (isCameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [isCameraOpen])

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) return

    const video = videoRef.current
    const canvas = canvasRef.current
    
    // Set canvas dimensions to match video
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    // Draw video frame to canvas
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    // Convert to file
    canvas.toBlob((blob) => {
      if (blob) {
        const capturedFile = new File([blob], "camera_capture.jpg", { type: "image/jpeg" })
        setFile(capturedFile)
        setPreview(URL.createObjectURL(capturedFile))
        stopCamera()
      }
    }, 'image/jpeg')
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

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  return (
    <div className="container">
      <div className="card">
        <h1>Eyegazer - Image Upload</h1>
        <p className="subtitle">Engagement Prediction AI</p>
        
        {!isCameraOpen ? (
          <div className="upload-section">
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleFileChange} 
              id="file-upload" 
              className="file-input"
            />
            <div className="button-group">
                <label htmlFor="file-upload" className="file-label">
                {file ? "Change Image" : "Upload Image"}
                </label>
                <button onClick={startCamera} className="camera-btn">
                Use Camera
                </button>
            </div>
          </div>
        ) : (
          <div className="camera-container">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="camera-video" 
            />
            <div className="camera-controls">
              <button onClick={captureImage} className="capture-btn">Capture</button>
              <button onClick={stopCamera} className="cancel-btn">Cancel</button>
            </div>
          </div>
        )}
        
        {/* Hidden canvas for capture */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {preview && !isCameraOpen && (
          <div className="preview-container">
            <img src={preview} alt="Upload preview" className="preview-image" />
          </div>
        )}

        {!isCameraOpen && (
            <button 
            onClick={handlePredict} 
            disabled={!file || loading}
            className="predict-btn"
            >
            {loading ? "Analyzing..." : "Predict Engagement"}
            </button>
        )}

        {error && <div className="error">{error}</div>}

        {result && !isCameraOpen && (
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
