import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Scorer from './pages/Scorer'
import Trending from './pages/Trending'
import Generator from './pages/Generator'
import Optimizer from './pages/Optimizer'
import OutlierScanner from './pages/OutlierScanner'

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/scorer" element={<Scorer />} />
          <Route path="/trending" element={<Trending />} />
          <Route path="/generator" element={<Generator />} />
          <Route path="/optimizer" element={<Optimizer />} />
          <Route path="/outliers" element={<OutlierScanner />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
