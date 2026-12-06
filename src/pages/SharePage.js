import { useParams } from "react-router-dom";
import { request } from "../api";
import { APP_NAME, LogoMark } from "../components/Brand";
import { money, prettyDate, units } from "../lib/format";
import { useLoad } from "../lib/useLoad";

const paidOn = (paidAt) =>
  new Date(paidAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

// What a tenant sees from their link: only their own floor's share.
function SharePage() {
  const { token } = useParams();
  const { data, error, loading } = useLoad(() => request(`/share/${encodeURIComponent(token)}`), [token]);

  if (loading) return <p className="container muted center">Loading…</p>;
  if (error) {
    return (
      <main className="container">
        <div className="alert alert-error" role="alert">{error}</div>
      </main>
    );
  }

  const [latest, ...older] = data.bills;

  return (
    <main className="container">
      <header className="app-header">
        <h1>{data.tenantName ? `Hi, ${data.tenantName}` : data.floor}</h1>
        <p>Your share of the electricity bill for {data.floor}, {data.house}.</p>
      </header>

      {!latest ? (
        <section className="card"><p className="muted">No bills have been shared yet.</p></section>
      ) : (
        <section className="card">
          <div className="card-head">
            <h2>Bill of {prettyDate(latest.billDate)}</h2>
            <span className={`chip ${latest.paidAt ? "chip-ok" : "chip-due"}`}>
              {latest.paidAt ? `Paid ${paidOn(latest.paidAt)}` : "Not paid yet"}
            </span>
          </div>

          <div className="due">
            <span className="due-label">Your share</span>
            <span className="due-amount">{money(latest.share)}</span>
            {latest.dueDate && !latest.paidAt && (
              <span className="hint">The electricity bill is due on {prettyDate(latest.dueDate)}.</span>
            )}
          </div>

          <div className="breakdown-static">
            <div className="row">
              <span>Your meter: {units(latest.units)} units × {money(latest.rate)}</span>
              <span>{money(latest.energyCost)}</span>
            </div>
            <div className="row">
              <span>Your part of the shared water pump</span>
              <span>{money(latest.waterShare)}</span>
            </div>
            <div className="row">
              <span>Taxes &amp; charges for your {latest.roomsInUse} of {latest.houseRoomsInUse} rooms</span>
              <span>{money(latest.taxShare)}</span>
            </div>
            {latest.discount > 0 && (
              <div className="row">
                <span>Discount</span>
                <span>−{money(latest.discount)}</span>
              </div>
            )}
            <div className="row total">
              <span>Total</span>
              <span>{money(latest.share)}</span>
            </div>
          </div>
        </section>
      )}

      {older.length > 0 && (
        <section className="card">
          <h2>Earlier bills</h2>
          <ul className="list">
            {older.map((b) => (
              <li key={b.billIso} className="row">
                <span>
                  <strong>{prettyDate(b.billDate)}</strong>
                  <span className="hint">{units(b.units)} units</span>
                </span>
                <span className="share-side">
                  <span>{money(b.share)}</span>
                  <span className={`chip ${b.paidAt ? "chip-ok" : "chip-due"}`}>{b.paidAt ? "Paid" : "Due"}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="hint center share-footer"><LogoMark size={18} /> Shared by your landlord with {APP_NAME}</p>
    </main>
  );
}

export default SharePage;
