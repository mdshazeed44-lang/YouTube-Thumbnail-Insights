import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { NicheProvider } from './context/NicheContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import Scorer from './pages/Scorer'
import Generator from './pages/Generator'
import Outliers from './pages/Outliers'
import Trending from './pages/Trending'
import MyChannel from './pages/MyChannel'
import Collections from './pages/Collections'

function App() {
  return (
    <NicheProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/scorer" element={<Scorer />} />
            <Route path="/outliers" element={<Outliers />} />
            <Route path="/trending" element={<Trending />} />
            <Route path="/generator" element={<Generator />} />
            <Route path="/my-channel" element={<MyChannel />} />
            <Route path="/collections" element={<Collections />} />
            <Route path="/collections/:collectionId" element={<Collections />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </NicheProvider>
  )
}

export default App
