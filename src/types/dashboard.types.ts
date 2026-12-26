export interface TodayStats {
  salesCount: number
  revenue: number
  woodSoldKg: number
}

export interface MonthlySaleStat {
  month: string
  salesCount: number
  woodSoldKg: number
  revenue: number
  amountCollected: number
}

export interface DashboardStats {
  totalCustomers: number
  totalSales: number
  totalWoodSoldKg: number
  totalSalesRevenue: number
  totalAmountCollected: number
  totalDueAmount: number
  dueSalesCount: number
  today: TodayStats
  monthlySales: MonthlySaleStat[]
}
