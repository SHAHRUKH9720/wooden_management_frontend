import { BrowserRouter } from 'react-router-dom'
import { StoreProvider } from './context/StoreContext'
import { AppRoutes } from './routes/AppRoutes'

function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <AppRoutes />
      </StoreProvider>
    </BrowserRouter>
  )
}

export default App
