import { initials } from '../utils.js'

export default function Avatar({ name = '', color = '#6d5efc', photo = '', size = 38 }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) }

  if (photo) {
    return (
      <img className="avatar avatar-photo" src={photo} alt={name} title={name} style={style} />
    )
  }

  return (
    <span className="avatar" title={name} style={{ ...style, background: color }}>
      {initials(name)}
    </span>
  )
}
