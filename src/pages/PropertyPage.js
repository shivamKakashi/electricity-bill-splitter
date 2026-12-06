import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { request } from "../api";
import PaidButton from "../components/PaidButton";
import UnitsChart from "../components/UnitsChart";
import { money, prettyDate, units } from "../lib/format";
import { floorLabel, paymentStatus, roomsInUse, shareUrl } from "../lib/property";
import { useLoad } from "../lib/useLoad";

function TenantLink({ property, floor }) {
  const [copied, setCopied] = useState(false);
  const url = shareUrl(floor.shareToken);
  const message = `Your electricity bill share for ${property.name} (${floor.name}): ${url}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  };

  return (
    <span className="link-actions">
      <button type="button" className="link-button" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</button>
      <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">WhatsApp</a>
    </span>
  );
}

function PropertyPage() {
  const { propertyId } = useParams();
  const { data, error, loading, setData } = useLoad(
    () =>
      Promise.all([
        request(`/properties/${propertyId}`),
        request(`/properties/${propertyId}/bills`),
      ]).then(([p, b]) => ({ property: p.property, bills: b.bills })),
    [propertyId]
  );

  if (loading) return <p className="muted center">Loading…</p>;
  if (error) return <div className="alert alert-error" role="alert">{error}</div>;

  const { property, bills } = data;
  const latest = bills[0];
  const replaceBill = (bill) =>
    setData((d) => ({ ...d, bills: d.bills.map((b) => (b.billIso === bill.billIso ? bill : b)) }));

  return (
    <>
      <header className="app-header">
        <p className="crumbs"><Link to="/dashboard">← Dashboard</Link></p>
        <div className="card-head">
          <h1>{property.name}</h1>
          <Link to={`/houses/${property._id}/edit`}>Edit house</Link>
        </div>
        {property.address && <p>{property.address}</p>}
      </header>

      <Link to={`/houses/${property._id}/bills/new`} className="btn btn-primary">Upload this month's bill</Link>

      {latest && (
        <section className="card">
          <div className="card-head">
            <h2>Latest bill · {prettyDate(latest.billDate)}</h2>
            <Link to={`/houses/${property._id}/bills/${latest.billIso}`} className="hint">Open</Link>
          </div>
          <ul className="shares">
            {latest.floors.filter((f) => f.share > 0).map((f) => (
              <li key={f.floorId}>
                <span>
                  <strong>{f.tenantName || f.name}</strong>
                  <span className="hint">{f.name} · {units(f.units)} units</span>
                </span>
                <span className="share-side">
                  <span className="share-amount">{money(f.share)}</span>
                  <PaidButton propertyId={property._id} bill={latest} floor={f} onChange={replaceBill} />
                </span>
              </li>
            ))}
          </ul>
          {latest.bill.dueDate && (
            <p className="hint">The bill is due on {prettyDate(latest.bill.dueDate)}.</p>
          )}
        </section>
      )}

      <UnitsChart bills={bills} />

      <section className="card">
        <h2>Floors and tenants</h2>
        <ul className="list">
          {property.floors.map((f) => (
            <li key={f.id}>
              <div className="row">
                <strong>{floorLabel(f)}</strong>
                <span className="muted small">{roomsInUse(f)} of {f.rooms.length} rooms in use</span>
              </div>
              <div className="row small">
                <span className="muted">
                  {f.kitchens} kitchen{f.kitchens === 1 ? "" : "s"} · {f.bathrooms} bathroom{f.bathrooms === 1 ? "" : "s"}
                  {f.tenantPhone ? ` · ${f.tenantPhone}` : ""}
                </span>
                <TenantLink property={property} floor={f} />
              </div>
            </li>
          ))}
        </ul>
        <p className="hint">
          Each tenant's link shows only their own share of every bill. They don't need an account.
        </p>
      </section>

      <section className="card">
        <h2>All bills</h2>
        {bills.length === 0 ? (
          <p className="muted">No bills yet. Upload the first one above.</p>
        ) : (
          <ul className="list">
            {bills.map((b) => {
              const status = paymentStatus(b);
              return (
                <li key={b.billIso}>
                  <Link to={`/houses/${property._id}/bills/${b.billIso}`} className="plain-link row">
                    <span>
                      <strong>{prettyDate(b.billDate)}</strong>
                      <span className="hint">{units(b.bill.netBilledUnits)} units · {money(b.bill.payableAmount)}</span>
                    </span>
                    <span className={`chip ${status.paid.length === status.payers.length ? "chip-ok" : "chip-due"}`}>
                      {status.paid.length} of {status.payers.length} paid
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

export default PropertyPage;
