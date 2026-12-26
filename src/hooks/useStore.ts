import { useContext } from 'react'
import { StoreContext } from '../context/store-context'
import type { StoreContextValue } from '../context/store-context'

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext)
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider')
  }
  return context
}
