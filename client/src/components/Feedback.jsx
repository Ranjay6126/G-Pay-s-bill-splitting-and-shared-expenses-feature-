export function Spinner() {
  return <div className="spinner" />
}

export function LoadingBlock() {
  return (
    <div className="loading-block">
      <Spinner />
    </div>
  )
}

export function EmptyState({ icon = '💸', title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <div className="empty-title">{title}</div>
      {text && <p className="empty-text">{text}</p>}
      {action && <div style={{ marginTop: 18 }}>{action}</div>}
    </div>
  )
}
