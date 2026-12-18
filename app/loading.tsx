export default function Loading() {
  return (
    <div className="wrap page" aria-busy="true" aria-label="Loading page">
      <div className="skeleton" style={{ height: 48, width: "42%", marginTop: 28, marginBottom: 20 }} />
      <div className="four">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton" />
        ))}
      </div>
    </div>
  );
}
