import { useState, useEffect } from 'react'
import { RiAddLine, RiDownloadLine, RiMoneyDollarCircleLine, RiDeleteBinLine, RiEditLine } from 'react-icons/ri'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import { financeAPI } from '../api/services'
import { Modal, EmptyState, PageLoader, Tabs, ConfirmDialog, StatCard } from '../components/ui'
import { fmt, downloadBlob, getErrMsg } from '../utils/helpers'
import toast from 'react-hot-toast'

const INCOME_CATS  = ['crop_sale','equipment_rent_income','subsidy','loan_received','other_income']
const EXPENSE_CATS = ['seed','fertilizer','pesticide','labor','irrigation','equipment_rent_expense','machinery','transport','loan_repayment','other_expense']
const PAYMENT_METHODS = ['cash','bank_transfer','upi','cheque','other']

const EMPTY_FORM = { type: 'expense', category: 'seed', amount: '', date: '', description: '', paymentMethod: 'cash' }
const PIE_COLORS = ['#16a34a','#22c55e','#4ade80','#86efac','#d4842a','#e29e42','#ecbc6e']

export default function FinancePage() {
  const [tab,          setTab]          = useState('summary')
  const [transactions, setTransactions] = useState([])
  const [summary,      setSummary]      = useState(null)
  const [loans,        setLoans]        = useState([])
  const [loading,      setLoading]      = useState(true)
  const [modalOpen,    setModalOpen]    = useState(false)
  const [editing,      setEditing]      = useState(null)
  const [deleting,     setDeleting]     = useState(null)
  const [saving,       setSaving]       = useState(false)
  const [form,         setForm]         = useState(EMPTY_FORM)
  const [year,         setYear]         = useState(new Date().getFullYear())

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  useEffect(() => { fetchAll() }, [year])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [txRes, sumRes, loanRes] = await Promise.all([
        financeAPI.getTransactions({ limit: 50 }),
        financeAPI.getSummary({ year }),
        financeAPI.getLoans(),
      ])
      setTransactions(txRes.data.docs || [])
      setSummary(sumRes.data.summary)
      setLoans(loanRes.data.docs || [])
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setLoading(false) }
  }

  const openAdd = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, date: new Date().toISOString().split('T')[0] })
    setModalOpen(true)
  }

  const openEdit = (t) => {
    setEditing(t._id)
    setForm({ type: t.type, category: t.category, amount: t.amount, date: t.date?.split('T')[0] || '', description: t.description || '', paymentMethod: t.paymentMethod || 'cash' })
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.amount || !form.category) return toast.error('Amount and category required')
    setSaving(true)
    try {
      if (editing) { await financeAPI.updateTxn(editing, form); toast.success('Updated') }
      else         { await financeAPI.addTransaction(form);      toast.success('Transaction added') }
      setModalOpen(false)
      fetchAll()
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    try {
      await financeAPI.deleteTxn(deleting)
      toast.success('Deleted')
      setDeleting(null)
      fetchAll()
    } catch (err) { toast.error(getErrMsg(err)) }
  }

  const handleDownloadPDF = async () => {
    try {
      const res = await financeAPI.downloadPDF({ year })
      downloadBlob(res.data, `finance-report-${year}.pdf`)
      toast.success('PDF downloaded!')
    } catch (err) { toast.error('Failed to download PDF') }
  }

  // Pie chart data from category breakdown
  const pieData = (summary?.categoryBreakdown || [])
    .filter((c) => c._id.type === 'expense')
    .slice(0, 7)
    .map((c) => ({ name: c._id.category.replace(/_/g, ' '), value: c.total }))

  if (loading) return (
    <div className="flex items-center justify-center min-h-[40vh]"><PageLoader /></div>
  )

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      <div className="app-toolbar gap-4">
        <h1 className="app-page-title">Finance Tracker</h1>
        <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full sm:w-auto">
          <select className="app-select sm:w-28" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {[2024,2025,2026].map((y) => <option key={y}>{y}</option>)}
          </select>
          <div className="flex gap-2">
            <button type="button" className="app-btn-outline flex-1 sm:flex-initial justify-center" onClick={handleDownloadPDF}>
              <RiDownloadLine size={16} /> PDF
            </button>
            <button type="button" className="btn-primary flex-1 sm:flex-initial justify-center" onClick={openAdd}>
              <RiAddLine size={16} /> Add
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
        <Tabs
          tabs={[{key:'summary',label:'Summary'},{key:'transactions',label:'Transactions'},{key:'loans',label:'Loans'}]}
          active={tab} onChange={setTab}
          variant="dark"
        />
      </div>

      {/* Summary tab */}
      {tab === 'summary' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <StatCard variant="dark" label="Total Income"  value={fmt.currency(summary?.totalIncome)}  icon={RiMoneyDollarCircleLine} color="green" />
            <StatCard variant="dark" label="Total Expense" value={fmt.currency(summary?.totalExpense)} icon={RiMoneyDollarCircleLine} color="red" />
            <StatCard variant="dark" className="sm:col-span-2 lg:col-span-1" label="Net Profit" value={fmt.currency(summary?.netProfit)} icon={RiMoneyDollarCircleLine} color={summary?.netProfit >= 0 ? 'green' : 'red'} />
          </div>

          {pieData.length > 0 && (
            <div className="app-panel">
              <h3 className="app-section-title">Expense Breakdown</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" paddingAngle={3}>
                      {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => fmt.currency(v)} contentStyle={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  {pieData.map((d, i) => (
                    <div key={i} className="flex items-center justify-between text-sm gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                        <span className="text-zinc-300 capitalize truncate">{d.name}</span>
                      </div>
                      <span className="font-medium text-white shrink-0">{fmt.currency(d.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Transactions tab */}
      {tab === 'transactions' && (
        <div className="app-panel-flush">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="bg-black/40 border-b border-white/10 text-left">
                  {['Date','Type','Category','Amount','Method','Note',''].map((h) => (
                    <th key={h} className="px-3 sm:px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-zinc-500">No transactions yet</td></tr>
                ) : transactions.map((t) => (
                  <tr key={t._id} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                    <td className="px-3 sm:px-4 py-3 text-zinc-500 whitespace-nowrap">{fmt.date(t.date)}</td>
                    <td className="px-3 sm:px-4 py-3"><span className={`badge ${t.type === 'income' ? 'badge-green' : 'badge-red'} capitalize`}>{t.type}</span></td>
                    <td className="px-3 sm:px-4 py-3 text-zinc-200 capitalize">{t.category.replace(/_/g,' ')}</td>
                    <td className={`px-3 sm:px-4 py-3 font-semibold whitespace-nowrap ${t.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>{fmt.currency(t.amount)}</td>
                    <td className="px-3 sm:px-4 py-3 text-zinc-500 capitalize">{t.paymentMethod}</td>
                    <td className="px-3 sm:px-4 py-3 text-zinc-500 max-w-[160px] truncate">{t.description || '—'}</td>
                    <td className="px-3 sm:px-4 py-3">
                      <div className="flex gap-1">
                        <button type="button" className="app-btn-ghost p-2" onClick={() => openEdit(t)} aria-label="Edit"><RiEditLine size={14} /></button>
                        <button type="button" className="app-btn-ghost-danger p-2" onClick={() => setDeleting(t._id)} aria-label="Delete"><RiDeleteBinLine size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Loans tab */}
      {tab === 'loans' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {loans.length === 0 ? (
            <div className="col-span-2 app-panel">
              <EmptyState variant="dark" icon={RiMoneyDollarCircleLine} title="No loans recorded" description="Track your bank loans and EMIs here" />
            </div>
          ) : loans.map((loan) => (
            <div key={loan._id} className="app-panel">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">{loan.lenderName}</p>
                  <p className="text-xs text-zinc-500 capitalize">{loan.lenderType}</p>
                </div>
                <span className={`badge shrink-0 ${loan.status === 'active' ? 'badge-green' : loan.status === 'overdue' ? 'badge-red' : 'badge-gray'} capitalize`}>
                  {loan.status}
                </span>
              </div>
              <div className="space-y-1.5 text-sm text-zinc-300">
                <div className="flex justify-between gap-2"><span className="text-zinc-500">Principal</span><span className="font-medium text-white">{fmt.currency(loan.principal)}</span></div>
                <div className="flex justify-between gap-2"><span className="text-zinc-500">Interest Rate</span><span className="text-white">{loan.interestRate}% p.a.</span></div>
                <div className="flex justify-between gap-2"><span className="text-zinc-500">EMI</span><span className="font-medium text-green-400">{fmt.currency(loan.emiAmount)}/mo</span></div>
                <div className="flex justify-between gap-2"><span className="text-zinc-500">Due Date</span><span className="text-white">{fmt.date(loan.dueDate)}</span></div>
                <div className="flex justify-between gap-2"><span className="text-zinc-500">Outstanding</span><span className="font-semibold text-red-400">{fmt.currency(loan.outstanding)}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Transaction Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Transaction' : 'Add Transaction'} size="sm">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Type</label>
              <select className="select" value={form.type} onChange={set('type')}>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input className="input" type="date" value={form.date} onChange={set('date')} />
            </div>
          </div>
          <div>
            <label className="label">Category</label>
            <select className="select" value={form.category} onChange={set('category')}>
              {(form.type === 'income' ? INCOME_CATS : EXPENSE_CATS).map((c) => (
                <option key={c} value={c}>{c.replace(/_/g,' ')}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Amount (₹) *</label>
              <input className="input" type="number" min="0" value={form.amount} onChange={set('amount')} placeholder="0" required />
            </div>
            <div>
              <label className="label">Payment Method</label>
              <select className="select" value={form.paymentMethod} onChange={set('paymentMethod')}>
                {PAYMENT_METHODS.map((m) => <option key={m} value={m} className="capitalize">{m.replace(/_/g,' ')}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <input className="input" value={form.description} onChange={set('description')} placeholder="Brief note..." />
          </div>
          <div className="flex gap-3">
            <button type="button" className="btn-ghost flex-1" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? '...' : 'Save'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={handleDelete}
        title="Delete Transaction" message="Delete this transaction permanently?" confirmLabel="Delete" />
    </div>
  )
}
