import { Link } from "react-router-dom";
import { request } from "../api";
import { useAuth } from "../auth";
import { money, prettyDate } from "../lib/format";
import { paymentStatus, roomSummary } from "../lib/property";
import { useLoad } from "../lib/useLoad";

function PropertyCard({ property }) {
  const bill = property.latestBill;
  const status = bill && paymentStatus(bill);

  return (
    <section className="card">
      <div className="card-head">
        <h2><Link to={`/houses/${property._id}`} className="plain-link">{property.name}</Link></h2>
        <Link to={`/houses/${property._id}/edit`} className="hint">Edit</Link>
      </div>
      {property.address && <p className="muted small">{property.address}</p>}
      <p className="muted small">{roomSummary(property)}</p>

      {bill ? (
        <div className="latest">
          <div className="row">
            <span>Latest bill · {prettyDate(bill.billDate)}</span>
            <strong>{money(bill.bill.payableAmount)}</strong>
          </div>
          <div className="chips">
            {status.payers.map((f) => (
              <span key={f.floorId} className={`chip ${f.paidAt ? "chip-ok" : "chip-due"}`}>
                {f.tenantName || f.name}: {f.paidAt ? "paid" : money(f.share)}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p className="hint">No bills yet.</p>
      )}

      <div className="actions">
        <Link to={`/houses/${property._id}/bills/new`} className="btn btn-primary">Upload bill</Link>
        <Link to={`/houses/${property._id}`} className="btn btn-secondary">Open</Link>
      </div>
    </section>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad(() => request("/properties"), []);
  const properties = data?.properties || [];

  const latest = properties.map((p) => p.latestBill).filter(Boolean).map(paymentStatus);
  const toCollect = latest.reduce((n, s) => n + s.unpaidAmount, 0);
  const unpaid = latest.reduce((n, s) => n + s.payers.length - s.paid.length, 0);

  return (
    <>
      <header className="app-header">
        <h1>Hi, {user.name.split(" ")[0]}</h1>
        <p>Your houses and this month's bills.</p>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error} <button type="button" className="link-button" onClick={reload}>Try again</button>
        </div>
      )}
      {loading && <p className="muted center">Loading…</p>}

      {!loading && !error && (
        <>
          {properties.length > 0 && (
            <div className="tiles">
              <div className="tile">
                <span className="tile-label">To collect</span>
                <span className="tile-value">{money(toCollect)}</span>
              </div>
              <div className="tile">
                <span className="tile-label">Unpaid tenants</span>
                <span className="tile-value">{unpaid}</span>
              </div>
              <div className="tile">
                <span className="tile-label">Houses</span>
                <span className="tile-value">{properties.length}</span>
              </div>
            </div>
          )}

          {properties.map((p) => <PropertyCard key={p._id} property={p} />)}

          {properties.length === 0 ? (
            <section className="card empty">
              <h2>Add your first house</h2>
              <p className="muted">
                Set up its floors, tenants and rooms once. Then upload each month's bill and see what
                every tenant owes.
              </p>
              <Link to="/houses/new" className="btn btn-primary">Add a house</Link>
            </section>
          ) : (
            <Link to="/houses/new" className="btn btn-secondary">Add another house</Link>
          )}
        </>
      )}
    </>
  );
}

export default Dashboard;
