export type Customer = {
  phone: string; customer_name: string; order_count: number; purchase_count: number;
  total_spent: number | null; unpriced_count: number; last_order_at: string;
  address: string | null; note: string;
}
export type CustomerOrder = {
  id: number; phone: string; status: string; created_at: string; final_total: number | null;
  subtotal_known: number; shipping_fee: number; has_contact_price: boolean;
  address: string | null; items: { name?: string; qty?: number; unit?: string }[];
}
export const crmStatus: Record<string, string> = {
  new: 'Đơn mới', confirmed: 'Đã xác nhận', shipping: 'Đang giao',
  completed: 'Hoàn tất', cancelled: 'Đã hủy',
}
export function crmMoney(value: number | null) {
  return value == null ? 'Chưa chốt' : new Intl.NumberFormat('vi-VN').format(value) + 'đ'
}
export function crmDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
}
const fold = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
export function crmSearch(customer: Customer, query: string) {
  const q = query.trim()
  if (!q) return true
  if (fold(customer.customer_name).includes(fold(q))) return true
  if (!/^[+\d\s().-]+$/.test(q)) return false
  const digits = q.replace(/\D/g, '')
  if (!digits) return false
  const phone = digits.replace(/^(?:0084|84)(?=[35789]\d{8}$)/, '0')
  return customer.phone.includes(phone)
}
