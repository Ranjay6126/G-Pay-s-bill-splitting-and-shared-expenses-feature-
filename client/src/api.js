const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })

  if (res.status === 204) return null

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`)
  }
  return data
}

const post = (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) })
const put = (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) })
const del = (path) => request(path, { method: 'DELETE' })

export const api = {
  health: () => request('/health'),

  // Users / friends
  listUsers: () => request('/users'),
  createUser: (body) => post('/users', body),
  updateUser: (id, body) => put(`/users/${id}`, body),
  deleteUser: (id) => del(`/users/${id}`),
  userOverview: (id) => request(`/users/${id}/overview`),

  // Groups
  listGroups: () => request('/groups'),
  createGroup: (body) => post('/groups', body),
  getGroup: (id) => request(`/groups/${id}`),
  deleteGroup: (id) => del(`/groups/${id}`),
  addMember: (groupId, userId) => post(`/groups/${groupId}/members`, { userId }),
  removeMember: (groupId, userId) => del(`/groups/${groupId}/members/${userId}`),

  // Expenses
  listExpenses: (groupId) => request(`/groups/${groupId}/expenses`),
  createExpense: (groupId, body) => post(`/groups/${groupId}/expenses`, body),
  deleteExpense: (id) => del(`/expenses/${id}`),

  // Balances & settlements
  getBalances: (groupId) => request(`/groups/${groupId}/balances`),
  listSettlements: (groupId) => request(`/groups/${groupId}/settlements`),
  createSettlement: (groupId, body) => post(`/groups/${groupId}/settlements`, body),
}
