import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Scorer from './pages/Scorer'
import Trending from './pages/Trending'
import Generator from './pages/Generator'
import Optimizer from './pages/Optimizer'
import OutlierScanner from './pages/OutlierScanner'
import OutlierDashboard from './pages/OutlierDashboard'
import TitleTester from './pages/TitleTester'
import RepeatWinners from './pages/RepeatWinners'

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
          <Route path="/dashboard" element={<OutlierDashboard />} />
          <Route path="/title-tester" element={<TitleTester />} />
          <Route path="/repeat-winners" element={<RepeatWinners />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
