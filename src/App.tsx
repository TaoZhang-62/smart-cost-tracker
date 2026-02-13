import { Routes, Route } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import ImportPage from './pages/ImportPage'
import ReviewPage from './pages/ReviewPage'
import StatsPage from './pages/StatsPage'
import AddPage from './pages/AddPage'
import { getDB } from './db'

function App() {
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // 初始化数据库
    getDB().then(() => {
      setIsLoading(false)
    })
  }, [])

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-content">
          <div className="loading-icon">💰</div>
          <h1 className="text-gradient">智能记账</h1>
          <div className="loading-spinner"></div>
        </div>
        <style>{`
          .loading-screen {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .loading-content {
            text-align: center;
          }
          .loading-icon {
            font-size: 4rem;
            margin-bottom: 1rem;
            animation: bounce 1s ease infinite;
          }
          .loading-content h1 {
            font-size: 2rem;
            margin-bottom: 1.5rem;
          }
          .loading-spinner {
            width: 40px;
            height: 40px;
            margin: 0 auto;
            border: 3px solid var(--bg-tertiary);
            border-top-color: var(--accent-primary);
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
          }
          @keyframes bounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    )
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/import" element={<ImportPage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/add" element={<AddPage />} />
      </Routes>
    </Layout>
  )
}

export default App
