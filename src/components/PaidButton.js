import { useState } from "react";
import { request } from "../api";

// Marks one floor's share of a saved bill as paid or not.
function PaidButton({ propertyId, bill, floor, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const toggle = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await request(`/properties/${propertyId}/bills/${bill.billIso}/payments`, {
        method: "PATCH",
        json: { floorId: floor.floorId, paid: !floor.paidAt },
      });
      onChange(result.bill);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      className={`paid-toggle ${floor.paidAt ? "is-paid" : ""}`}
      onClick={toggle}
      disabled={busy}
      aria-pressed={Boolean(floor.paidAt)}
      title={error || (floor.paidAt ? "Tap to mark as not paid" : "Tap to mark as paid")}
    >
      {busy ? "…" : floor.paidAt ? "Paid ✓" : "Mark paid"}
    </button>
  );
}

export default PaidButton;
