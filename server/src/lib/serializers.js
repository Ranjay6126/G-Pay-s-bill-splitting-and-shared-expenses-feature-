export const PALETTE = ['#6d5efc', '#00c2a8', '#ff7a59', '#f5b301', '#ff5c8a', '#4cc9f0']

export const toUser = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  avatarColor: row.avatar_color,
  photo: row.photo || '',
  createdBy: row.created_by ?? null,
  createdAt: row.created_at,
})

export const toGroup = (row) => ({
  id: row.id,
  name: row.name,
  description: row.description,
  createdBy: row.created_by ?? null,
  createdAt: row.created_at,
})
