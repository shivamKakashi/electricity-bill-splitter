import { floorLabel } from "../lib/property";
import { prettyDate, units } from "../lib/format";

function UnitsInput(props) {
  return (
    <span className="input-suffix">
      <input type="number" inputMode="decimal" step="0.01" min="0" placeholder="0" {...props} />
      <span>units</span>
    </span>
  );
}

// For each floor: which rooms are in use this month and its meter units.
function FloorsEditor({ floors, entries, onChange, carryIn, onCarryInChange, previous, split, billedUnits }) {
  const toggleRoom = (floorId, roomId) => {
    const roomIds = entries[floorId].roomIds;
    onChange(floorId, {
      roomIds: roomIds.includes(roomId) ? roomIds.filter((id) => id !== roomId) : [...roomIds, roomId],
    });
  };
  const over = split.floorTotal > billedUnits;

  return (
    <section className="card">
      <h2>Floors this month</h2>
      <p className="hint">Tap a room to mark it empty. Taxes are shared by the rooms in use.</p>

      {floors.map((floor) => {
        const entry = entries[floor.id];
        const inUse = entry.roomIds.length;
        return (
          <div key={floor.id} className="floor-block">
            <div className="row">
              <strong>{floorLabel(floor)}</strong>
              <span className="hint inline">{inUse} of {floor.rooms.length} rooms in use</span>
            </div>
            <div className="chips" role="group" aria-label={`Rooms in use on ${floor.name}`}>
              {floor.rooms.map((room) => {
                const on = entry.roomIds.includes(room.id);
                return (
                  <button
                    key={room.id}
                    type="button"
                    className={`chip-toggle${on ? " on" : ""}`}
                    aria-pressed={on}
                    onClick={() => toggleRoom(floor.id, room.id)}
                  >
                    {on ? "✓ " : ""}{room.name}
                  </button>
                );
              })}
            </div>
            {inUse > 0 ? (
              <label className="field field-row">
                <span className="field-label">Meter units</span>
                <UnitsInput
                  value={entry.units}
                  onChange={(e) => onChange(floor.id, { units: e.target.value })}
                />
              </label>
            ) : (
              <p className="hint">Empty this month: pays nothing, and the bill is shared by the other floors.</p>
            )}
          </div>
        );
      })}

      <label className="field field-row">
        <span className="field-label">
          Carried from last bill
          <span className="hint">
            {previous ? `From ${prettyDate(previous.billDate)}, change it if needed` : "Extra floor units not yet settled"}
          </span>
        </span>
        <UnitsInput value={carryIn} onChange={(e) => onCarryInChange(e.target.value)} />
      </label>

      {split && split.floorTotal > 0 && (
        <p className={`meter-check${over ? " is-over" : ""}`}>
          Floors total <strong>{units(split.floorTotal)}</strong> of {units(billedUnits)} units billed
          {over
            ? `: ${units(split.newExtraUnits)} units over the main meter`
            : `: ${units(billedUnits - split.floorTotal)} units for the water pump`}
        </p>
      )}
    </section>
  );
}

export default FloorsEditor;
