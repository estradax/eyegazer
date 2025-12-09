import { useEffect, useRef, useState } from 'react'
import '../App.css'

function WebcamStream() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const ws = useRef(null)
  const [logs, setLogs] = useState([])
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    // Start Webcam
    const startWebcam = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true })
            if (videoRef.current) {
                videoRef.current.srcObject = stream
            }
        } catch (err) {
            setError("Error accessing webcam: " + err.message)
            console.error(err)
        }
    }
    startWebcam()

    // Connect WS
    const socket = new WebSocket("ws://127.0.0.1:8000/ws")
    ws.current = socket

    socket.onopen = () => setIsConnected(true)
    socket.onclose = () => setIsConnected(false)
    socket.onerror = (e) => {
        console.error("WebSocket error:", e)
        setError("WebSocket connection failed")
    }

    socket.onmessage = (event) => {
        try {
             const data = JSON.parse(event.data)
             // Add timestamp
             data.timestamp = new Date().toLocaleTimeString()
             setLogs(prev => [data, ...prev].slice(0, 20)) // Keep last 20
        } catch(e) {
            console.error("Error parsing message", e)
        }
    }

    return () => {
        if (socket) socket.close()
        if (videoRef.current && videoRef.current.srcObject) {
            videoRef.current.srcObject.getTracks().forEach(track => track.stop())
        }
    }
  }, [])

  useEffect(() => {
    // Send frames loop
    const interval = setInterval(() => {
        if (ws.current && ws.current.readyState === WebSocket.OPEN && videoRef.current && canvasRef.current) {
            const context = canvasRef.current.getContext('2d')
            if (videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
                 // Draw resizing to 224x224 directly to save bandwidth
                context.drawImage(videoRef.current, 0, 0, 224, 224) 
                
                canvasRef.current.toBlob((blob) => {
                    if(blob) ws.current.send(blob)
                }, 'image/jpeg', 0.7) 
            }
        }
    }, 200) // ~5 FPS

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="container webcam-container">
      <div className="card full-width-card">
        <h1>Live Webcam Analysis</h1>
        <div className="status-bar">
             Status: <span className={isConnected ? "status-ok" : "status-err"}>
                {isConnected ? "Connected" : "Disconnected"}
             </span>
             {error && <span className="error-msg"> | {error}</span>}
        </div>

        <div className="split-view">
            <div className="video-section">
                <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    muted 
                    className="live-video"
                />
                {/* Hidden canvas for capture */}
                <canvas 
                    ref={canvasRef} 
                    width="224" 
                    height="224" 
                    style={{display: 'none'}}
                />
            </div>

            <div className="logs-section">
                <h3>Prediction Log</h3>
                <div className="logs-list">
                    {logs.map((log, idx) => (
                        <div key={idx} className="log-item">
                            <span className="log-time">[{log.timestamp}]</span>
                            <span className={`log-class ${log.predicted_class}`}>
                                {log.predicted_class}
                            </span>
                            <span className="log-conf">
                                {(log.confidence_score).toFixed(1)}%
                            </span>
                        </div>
                    ))}
                    {logs.length === 0 && <div className="no-logs">Waiting for stream...</div>}
                </div>
            </div>
        </div>
      </div>
    </div>
  )
}

export default WebcamStream
