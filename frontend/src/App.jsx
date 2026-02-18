import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { NicheProvider } from './context/NicheContext'
import { GlobalFiltersProvider } from './context/GlobalFiltersContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import Scorer from './pages/Scorer'
import Generator from './pages/Generator'
import Outliers from './pages/Outliers'
import Bruhancer from './pages/Bruhancer'
import Thumbnails from './pages/Thumbnails'
import MyChannel from './pages/MyChannel'
import Collections from './pages/Collections'
// import AmbientNoiseVisualizer from './pages/AmbientNoiseVisualizer' // removed
import Workflow from './pages/Workflow'
import WorkflowLab from './pages/WorkflowLab'
import StrategyLab from './pages/StrategyLab'

function App() {
  return (
    <NicheProvider>
      <GlobalFiltersProvider>
      <BrowserRouter>
        <div className="bg-noise" />
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/scorer" element={<Scorer />} />
            <Route path="/outliers" element={<Outliers />} />
            <Route path="/bruhancer" element={<Bruhancer />} />
            <Route path="/thumbnails" element={<Thumbnails />} />
            <Route path="/generator" element={<Generator />} />
            <Route path="/my-channel" element={<MyChannel />} />
            <Route path="/collections" element={<Collections />} />
            <Route path="/collections/:collectionId" element={<Collections />} />
            {/* <Route path="/visualizer" element={<AmbientNoiseVisualizer />} /> removed */}
            <Route path="/workflow" element={<Workflow />} />
            <Route path="/workflow-lab" element={<WorkflowLab />} />
            <Route path="/strategy-lab" element={<StrategyLab />} />
          </Routes>
        </Layout>
      </BrowserRouter>
      </GlobalFiltersProvider>
    </NicheProvider>
  )
}

export default App
