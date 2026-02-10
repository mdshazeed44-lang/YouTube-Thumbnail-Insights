import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { NicheProvider } from './context/NicheContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import Scorer from './pages/Scorer'
import Generator from './pages/Generator'
import Optimizer from './pages/Optimizer'
import Outliers from './pages/Outliers'
import MyChannel from './pages/MyChannel'

function App() {
  return (
    <NicheProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/scorer" element={<Scorer />} />
            <Route path="/outliers" element={<Outliers />} />
            <Route path="/generator" element={<Generator />} />
            <Route path="/optimizer" element={<Optimizer />} />
            <Route path="/my-channel" element={<MyChannel />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </NicheProvider>
  )
}

export default App
