import type { Sale } from '../types/sale.types'
import { calculateSaleTotal } from '../utils/calculations'

function createMockSale(
  id: string,
  customerId: string,
  saleDate: string,
  quantityKg: number,
  ratePerKg: number,
): Sale {
  return {
    id,
    customerId,
    saleDate,
    quantityKg,
    ratePerKg,
    totalAmount: calculateSaleTotal(quantityKg, ratePerKg),
  }
}

export const MOCK_SALES: Sale[] = [
  createMockSale('SAL-1001', 'CUST-001', '2026-06-15', 850, 62),
  createMockSale('SAL-1002', 'CUST-002', '2026-06-22', 620, 75),
  createMockSale('SAL-1003', 'CUST-003', '2026-07-04', 1200, 58),
  createMockSale('SAL-1004', 'CUST-004', '2026-07-18', 480, 64),
  createMockSale('SAL-1005', 'CUST-001', '2026-07-29', 940, 65),
  createMockSale('SAL-1006', 'CUST-005', '2026-08-06', 760, 70),
  createMockSale('SAL-1007', 'CUST-006', '2026-08-19', 1500, 54),
  createMockSale('SAL-1008', 'CUST-007', '2026-08-27', 1120, 60),
  createMockSale('SAL-1009', 'CUST-002', '2026-09-05', 540, 78),
  createMockSale('SAL-1010', 'CUST-008', '2026-09-12', 410, 82),
  createMockSale('SAL-1011', 'CUST-003', '2026-09-20', 980, 61),
  createMockSale('SAL-1012', 'CUST-009', '2026-09-28', 690, 56),
  createMockSale('SAL-1013', 'CUST-004', '2026-10-03', 530, 66),
  createMockSale('SAL-1014', 'CUST-010', '2026-10-11', 875, 68),
  createMockSale('SAL-1015', 'CUST-006', '2026-10-19', 1320, 55),
  createMockSale('SAL-1016', 'CUST-011', '2026-10-25', 1050, 72),
  createMockSale('SAL-1017', 'CUST-005', '2026-11-02', 640, 74),
  createMockSale('SAL-1018', 'CUST-012', '2026-11-09', 490, 52),
  createMockSale('SAL-1019', 'CUST-001', '2026-11-16', 1180, 66),
  createMockSale('SAL-1020', 'CUST-007', '2026-11-22', 910, 63),
  createMockSale('SAL-1021', 'CUST-009', '2026-11-29', 740, 58),
  createMockSale('SAL-1022', 'CUST-008', '2026-12-03', 560, 85),
  createMockSale('SAL-1023', 'CUST-010', '2026-12-08', 820, 70),
  createMockSale('SAL-1024', 'CUST-003', '2026-12-12', 1400, 62),
  createMockSale('SAL-1025', 'CUST-011', '2026-12-16', 960, 74),
  createMockSale('SAL-1026', 'CUST-002', '2026-12-20', 710, 80),
  createMockSale('SAL-1027', 'CUST-006', '2026-12-22', 1650, 56),
  createMockSale('SAL-1028', 'CUST-001', '2026-12-24', 520, 68),
]
