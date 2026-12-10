import { initials } from '../utils.js'

export default function Avatar({ name = '', color = '#6d5efc', size = 38 }) {
  return (
    <span
      className="avatar"
      title={name}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38), background: color }}
    >
      {initials(name)}
    </span>
  )
}
