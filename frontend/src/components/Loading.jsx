export function PageLoader() {
  return <div className="page-loader" role="status" aria-label="Loading"><span className="spinner" /></div>;
}

export function CardSkeletons({ count = 6 }) {
  return (
    <div className="grid grid--cards" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card skeleton-card">
          <span className="skeleton skeleton--short" />
          <span className="skeleton skeleton--title" />
          <span className="skeleton" />
          <span className="skeleton" />
          <span className="skeleton skeleton--short" />
        </div>
      ))}
    </div>
  );
}
