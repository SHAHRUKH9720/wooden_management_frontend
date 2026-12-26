import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { CustomerDetails } from '../pages/Customers/CustomerDetails'
import { Customers } from '../pages/Customers/Customers'
import { Dashboard } from '../pages/Dashboard/Dashboard'
import { NotFound } from '../pages/NotFound'
import { NewSale } from '../pages/Sales/NewSale'
import { Sales } from '../pages/Sales/Sales'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/customers/:id" element={<CustomerDetails />} />
        <Route path="/sales" element={<Sales />} />
        <Route path="/sales/new" element={<NewSale />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
