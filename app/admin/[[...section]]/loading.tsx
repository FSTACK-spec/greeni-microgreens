export default function AdminLoading() {
  return (
    <div className="admin-frame" aria-busy="true" aria-label="Loading administration">
      <div className="admin-brandbar">
        <div className="wrap admin-brandbar-in">
          <div className="skeleton" style={{ width: 160, height: 32 }} />
          <div className="skeleton" style={{ width: 220, height: 32 }} />
        </div>
      </div>
      <div className="wrap page admin-shell">
        <div className="skeleton" style={{ width: 220, height: 40, margin: "24px 0 18px" }} />
        <div className="account-layout admin-layout">
          <div className="skeleton" style={{ height: 340 }} />
          <div style={{ display: "grid", gap: 14 }}>
            <div className="dashboard-grid admin-kpis admin-kpis-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton" style={{ height: 88 }} />
              ))}
            </div>
            <div className="skeleton" style={{ height: 220 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
