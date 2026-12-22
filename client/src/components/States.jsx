// Состояния: скелетоны и ошибка с повтором
export function Skeletons({ count = 6 }) {
  return (
    <div className="grid" aria-busy="true" aria-label="Загрузка работ">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton">
          <div className="skeleton__media" />
          <div className="skeleton__line" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state" role="alert">
      <h2>Не получилось загрузить</h2>
      <p>{message}</p>
      <button type="button" className="btn" onClick={onRetry}>Повторить</button>
    </div>
  );
}
