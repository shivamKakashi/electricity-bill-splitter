import { money, units } from "../lib/format";
import PaidButton from "./PaidButton";

// Who pays what, with the working shown. Paid buttons appear once the split is saved.
function SplitSummary({ bill, floors, split, saved, propertyId, onPaidChange }) {
  const byId = new Map(floors.map((f) => [f.id, f]));
  const savedFloors = new Map((saved?.floors || []).map((f) => [f.floorId, f]));
  const payers = split.floors.filter((f) => f.occupied);

  return (
    <section className="card">
      <h2>Who pays what</h2>

      <ul className="shares">
        {payers.map((f) => {
          const floor = byId.get(f.id);
          const savedFloor = savedFloors.get(f.id);
          return (
            <li key={f.id}>
              <span>
                <strong>{floor.tenantName || floor.name}</strong>
                <span className="hint">
                  {floor.tenantName ? `${floor.name} · ` : ""}{units(f.units)} units · {f.roomsInUse} of {split.roomsInUse} rooms
                </span>
              </span>
              <span className="share-side">
                <span className="share-amount">{money(f.share)}</span>
                {savedFloor && (
                  <PaidButton propertyId={propertyId} bill={saved} floor={savedFloor} onChange={onPaidChange} />
                )}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="row total">
        <span>Total collected</span>
        <span>{money(split.totalShares)}</span>
      </div>
      <div className="row muted">
        <span>Bill amount</span>
        <span>{money(bill.payableAmount)}</span>
      </div>

      {split.carryUsed > 0 && (
        <div className="alert alert-info">
          {units(split.carryUsed)} extra units from the last bill were taken off this month's water
          usage, so {money(split.carryUsed * split.rate)} less is collected.
        </div>
      )}
      {split.carryOutUnits > 0 && (
        <div className="alert alert-warn">
          {split.newExtraUnits > 0 &&
            `The floor meters show ${units(split.newExtraUnits)} units more than the main meter. Each floor still pays for its own meter, so the extra is collected now. `}
          <strong>
            {units(split.carryOutUnits)} units ({money(split.carryOutUnits * split.rate)})
          </strong>{" "}
          will be taken off next month's water usage once you save.
        </div>
      )}

      <details className="breakdown">
        <summary>How this was worked out</summary>
        <div className="row"><span>Energy rate</span><span>{money(split.rate)}/unit</span></div>
        <div className="row">
          <span>Water pump units, shared by {split.occupiedCount} floor{split.occupiedCount === 1 ? "" : "s"}</span>
          <span>{units(split.waterUnits)}</span>
        </div>
        <div className="row">
          <span>Taxes &amp; charges, shared by {split.roomsInUse} rooms in use</span>
          <span>{money(split.taxes)}</span>
        </div>
        <div className="row"><span>Discount, shared by rooms in use</span><span>{money(split.overcharge)}</span></div>
        {payers.map((f) => (
          <div className="row formula" key={f.id}>
            <span>{byId.get(f.id).name}</span>
            <span>
              {money(f.energyCost)} + {money(f.waterShare)} + {money(f.taxShare)} − {money(f.discount)}
            </span>
          </div>
        ))}
        <p className="hint">Each line: own units + water share + taxes for its rooms − discount.</p>
      </details>
    </section>
  );
}

export default SplitSummary;
