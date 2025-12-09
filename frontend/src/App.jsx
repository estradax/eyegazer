import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import Home from './pages/Home'
import WebcamStream from './pages/WebcamStream'
import './App.css'

function App() {
  return (
    <Router>
      <div className="app-wrapper">
        <nav className="navbar">
          <div className="nav-brand">Eyegazer</div>
          <div className="nav-links">
            <Link to="/" className="nav-link">Image Upload</Link>
            <Link to="/webcam" className="nav-link">Webcam Mode</Link>
          </div>
        </nav>
        
        <main className="main-content">
            <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/webcam" element={<WebcamStream />} />
            </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App
