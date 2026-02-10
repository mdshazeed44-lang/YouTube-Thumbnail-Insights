import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Scorer from './pages/Scorer'
import Generator from './pages/Generator'
import Optimizer from './pages/Optimizer'
import Outliers from './pages/Outliers'

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/scorer" element={<Scorer />} />
          <Route path="/outliers" element={<Outliers />} />
          <Route path="/generator" element={<Generator />} />
          <Route path="/optimizer" element={<Optimizer />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
