import React, { createContext, useContext, useState, useEffect } from 'react'

const NicheContext = createContext()

const STORAGE_KEY = 'yta_my_niche'

export const NicheProvider = ({ children }) => {
  const [niche, setNicheState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved).niche : ''
    } catch {
      return ''
    }
  })

  const [channelUrl, setChannelUrlState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved).channelUrl : ''
    } catch {
      return ''
    }
  })

  // Persist to localStorage whenever niche or channelUrl changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ niche, channelUrl }))
  }, [niche, channelUrl])

  const setNiche = (newNiche) => {
    setNicheState(newNiche)
  }

  const setChannelUrl = (newUrl) => {
    setChannelUrlState(newUrl)
  }

  const value = {
    niche,
    setNiche,
    channelUrl,
    setChannelUrl,
  }

  return <NicheContext.Provider value={value}>{children}</NicheContext.Provider>
}

export const useNiche = () => {
  const context = useContext(NicheContext)
  if (!context) {
    throw new Error('useNiche must be used within a NicheProvider')
  }
  return context
}
