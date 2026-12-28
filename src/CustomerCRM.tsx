import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from './lib/supabase'
import { crmMoney, crmSearch, crmStatus, crmDate, type Customer, type CustomerOrder } from './lib/customerCRM'

const PAGE = 50
const missingSchema = (error: { code?: string }) => ['42P01', 'PGRST205', 'PGRST204'].includes(error.code || '')

export default function CustomerCRM({ onDirty }: { onDirty?: (dirty: boolean) => void }) {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [historyError, setHistoryError] = useState('')
  const [notice, setNotice] = useState('')
  const [more, setMore] = useState(false)
  const listEpoch = useRef(0)
  const historyEpoch = useRef(0)
  const mounted = useRef(false)
  const current = customers.find(c => c.phone === selected)
  const shown = useMemo(() => customers.filter(c => crmSearch(c, query)), [customers, query])

  async function refresh() {
    if (!supabase) return
    const epoch = ++listEpoch.current
    setLoading(true); setError('')
    const activation = await supabase.from('crm_activation').select('id').eq('id', 1).maybeSingle()
    if (!mounted.current || epoch !== listEpoch.current) return
    if (activation.error || !activation.data) {
      setCustomers([]); setSelected(null); setLoading(false)
      setError(!activation.error ? 'CRM đang chờ duyệt danh sách đơn thử nghiệm.' :
        missingSchema(activation.error) ? 'CRM chưa được triển khai cơ sở dữ liệu. Không có dữ liệu nào được thay đổi.' : 'Không tải được trạng thái CRM. Vui lòng thử lại.')
      return
    }
    const rows: Customer[] = []
    for (let offset = 0; ; offset += PAGE) {
      const { data, error: failure } = await supabase.from('crm_customers')
        .select('phone,customer_name,order_count,purchase_count,total_spent,unpriced_count,last_order_at,address,note')
        .order('last_order_at', { ascending: false }).order('phone').range(offset, offset + PAGE - 1).returns<Customer[]>()
      if (!mounted.current || epoch !== listEpoch.current) return
      if (failure) {
        setCustomers([]); setSelected(null); setLoading(false)
        setError(missingSchema(failure) ? 'CRM chưa được triển khai cơ sở dữ liệu. Không có dữ liệu nào được thay đổi.' : 'Không tải được khách hàng. Vui lòng thử lại.')
        return
      }
      rows.push(...(data ?? []))
      if ((data?.length ?? 0) < PAGE) break
    }
    setCustomers(rows)
    setSelected(old => rows.some(c => c.phone === old) ? old : null)
    setLoading(false)
  }

  async function loadHistory(phone: string, offset = 0) {
    if (!supabase) return
    const epoch = ++historyEpoch.current
    setHistoryLoading(true); setHistoryError('')
    const { data, error: failure } = await supabase.from('crm_orders')
      .select('id,phone,status,created_at,final_total,subtotal_known,has_contact_price,shipping_fee,items,address')
      .eq('phone', phone).order('created_at', { ascending: false }).order('id', { ascending: false })
      .range(offset, offset + PAGE - 1).returns<CustomerOrder[]>()
    if (!mounted.current || epoch !== historyEpoch.current) return
    setHistoryLoading(false)
    if (failure) { setHistoryError('Không tải được lịch sử đơn hàng.'); return }
    setOrders(old => offset ? [...old, ...(data ?? [])] : data ?? [])
    setMore((data?.length ?? 0) === PAGE)
  }

  useEffect(() => {
    mounted.current = true
    void refresh()
    return () => { mounted.current = false; ++listEpoch.current; ++historyEpoch.current }
  }, [])

  useEffect(() => {
    setOrders([]); setMore(false); setHistoryError(''); setNotice('')
    if (selected) void loadHistory(selected)
    else { ++historyEpoch.current; setHistoryLoading(false) }
  }, [selected])

  useEffect(() => { setNote(current?.note ?? '') }, [selected, current?.note])
  useEffect(() => { onDirty?.(saving || Boolean(current && note !== current.note)); return () => onDirty?.(false) }, [saving, current, note, onDirty])

  async function saveNote() {
    if (!supabase || !current || saving || note === current.note) return
    const phone = current.phone, value = note.trim()
    setSaving(true); setNotice('')
    const { error: failure } = await supabase.rpc('crm_save_note', { p_phone: phone, p_note: value })
    if (!mounted.current) return
    setSaving(false)
    if (failure) { setNotice('Không lưu được ghi chú. Vui lòng thử lại.'); return }
    setCustomers(old => old.map(c => c.phone === phone ? { ...c, note: value } : c))
    setNotice('Đã lưu ghi chú.')
  }

  function selectCustomer(phone: string) {
    if (saving || phone === selected) return
    if (current && note !== current.note && !window.confirm('Bỏ ghi chú chưa lưu?')) return
    setSelected(phone)
  }

  return <section className="crmWorkspace" aria-label="Quản lý khách hàng">
    <aside className="crmList">
      <div className="crmListHeader"><h2>Khách hàng</h2><button type="button" disabled={loading || saving} onClick={() => { if (current && note !== current.note && !window.confirm('Bỏ ghi chú chưa lưu?')) return; setSelected(null); void refresh() }}>Làm mới</button></div>
      <label className="crmSearch"><span>Tìm theo tên hoặc SĐT</span><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Tên, số điện thoại..." /></label>
      {error ? <p className="adminMessage" role="alert">{error}</p> : loading ? <p role="status">Đang tải khách hàng…</p> : <>
        <small>{shown.length} / {customers.length} khách hàng</small>
        <div className="crmRows">{shown.map(c => <button key={c.phone} type="button" disabled={saving} className={selected === c.phone ? 'active' : ''} aria-pressed={selected === c.phone} onClick={() => selectCustomer(c.phone)}>
          <strong>{c.customer_name || 'Chưa có tên'}</strong><span>{c.phone}</span><small>{c.purchase_count} đơn hoàn tất · {crmMoney(c.total_spent)}</small>
        </button>)}</div>
        {!shown.length && <p>Không có khách hàng phù hợp.</p>}
      </>}
    </aside>
    <article className="crmDetail">
      {!current ? <p>Chọn khách hàng để xem hồ sơ và lịch sử mua hàng.</p> : <>
        <header><h2>{current.customer_name || 'Chưa có tên'}</h2><a href={'tel:' + current.phone}>{current.phone}</a></header>
        <div className="crmMetrics">
          <div><small>Tổng đơn</small><strong>{current.order_count}</strong></div>
          <div><small>Đơn hoàn tất</small><strong>{current.purchase_count}</strong></div>
          <div><small>Tổng chi tiêu đã chốt</small><strong>{crmMoney(current.total_spent)}</strong>{Number(current.unpriced_count) > 0 && <small>{current.unpriced_count} đơn hoàn tất chưa chốt tiền</small>}</div>
        </div>
        <dl className="crmInfo"><div><dt>Địa chỉ thường dùng</dt><dd>{current.address || 'Chưa có địa chỉ'}</dd></div><div><dt>Đơn gần nhất</dt><dd>{crmDate(current.last_order_at)}</dd></div></dl>
        <form className="crmNote" onSubmit={e => { e.preventDefault(); void saveNote() }}>
          <label htmlFor="crm-note">Ghi chú nội bộ</label><textarea id="crm-note" rows={3} maxLength={2000} value={note} onChange={e => setNote(e.target.value)} disabled={saving} placeholder="Khách quen, giờ giao, món thường mua…" />
          <div><button type="submit" disabled={saving || note === current.note}>{saving ? 'Đang lưu…' : 'Lưu ghi chú'}</button>{notice && <span role="status">{notice}</span>}</div>
        </form>
        <h3>Lịch sử đơn hàng</h3>
        {historyError && <p role="alert" className="adminMessage">{historyError} <button type="button" onClick={() => void loadHistory(current.phone, orders.length)}>Thử lại</button></p>}
        {orders.map(o => <details key={o.id} className="crmOrder"><summary><strong>#{o.id}</strong><span>{crmStatus[o.status] || o.status}</span><span>{crmDate(o.created_at)}</span><strong>{crmMoney(o.final_total)}</strong></summary>
          {o.address && <p>Địa chỉ: {o.address}</p>}
          <ul>{(Array.isArray(o.items) ? o.items : []).map((item, index) => <li key={index}>{item.name || 'Sản phẩm'} · {item.qty ?? '—'} {item.unit || ''}</li>)}</ul>
          {o.final_total == null && <p>Chưa chốt tiền.</p>}
        </details>)}
        {!historyLoading && !historyError && !orders.length && <p>Chưa có đơn hàng.</p>}
        {historyLoading && <p role="status">Đang tải lịch sử…</p>}
        {more && <button type="button" disabled={historyLoading} onClick={() => void loadHistory(current.phone, orders.length)}>Xem thêm</button>}
      </>}
    </article>
  </section>
}
