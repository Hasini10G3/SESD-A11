
function calculateTotal(transactions) {
  if (!Array.isArray(transactions)) throw new TypeError('transactions must be an array')
  return transactions.reduce((s, t) => s + Number(t.amount || 0), 0)
}

function validateTransaction(tx) {
  if (!tx || typeof tx !== 'object') return {ok:false, error:'invalid object'}
  if (!tx.title || String(tx.title).trim().length === 0) return {ok:false, error:'title required'}
  if (isNaN(Number(tx.amount)) || Number(tx.amount) === 0) return {ok:false, error:'amount must be non-zero number'}
  if (tx.date) {
    const d = new Date(tx.date)
    if (isNaN(d.getTime())) return {ok:false, error:'invalid date'}
  }
  return {ok:true}
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { calculateTotal, validateTransaction }
}

if (typeof window !== 'undefined') {
  window.utils = { calculateTotal, validateTransaction }
}
