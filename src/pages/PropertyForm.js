import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { request } from "../api";

const FLOOR_NAMES = ["Ground floor", "First floor", "Second floor", "Third floor", "Fourth floor", "Fifth floor"];

let tempId = 0;
const newRoom = (n) => ({ key: `new-${++tempId}`, name: `Room ${n}`, inUse: true });
const newFloor = (i) => ({
  key: `new-${++tempId}`,
  name: FLOOR_NAMES[i] || `Floor ${i + 1}`,
  tenantName: "",
  tenantPhone: "",
  kitchens: 1,
  bathrooms: 1,
  rooms: [newRoom(1), newRoom(2)],
});

// Saved floors and rooms keep their id; `key` is for React only.
const withKeys = (property) => ({
  ...property,
  floors: property.floors.map((f) => ({ ...f, key: f.id, rooms: f.rooms.map((r) => ({ ...r, key: r.id })) })),
});

function Stepper({ label, value, min, max, onChange }) {
  return (
    <div className="stepper">
      <span className="field-label">{label}</span>
      <span className="stepper-controls">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
        <span aria-live="polite">{value}</span>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
      </span>
    </div>
  );
}

function PropertyForm() {
  const { propertyId } = useParams();
  const isEdit = Boolean(propertyId);
  const navigate = useNavigate();

  const [form, setForm] = useState(
    isEdit ? null : { name: "", address: "", accountNumber: "", floors: [newFloor(0)] }
  );
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    request(`/properties/${propertyId}`)
      .then((r) => setForm(withKeys(r.property)))
      .catch((err) => setError(err.message));
  }, [isEdit, propertyId]);

  if (!form) {
    return error ? <div className="alert alert-error">{error}</div> : <p className="muted center">Loading…</p>;
  }

  const setFloor = (i, patch) =>
    setForm({ ...form, floors: form.floors.map((f, j) => (j === i ? { ...f, ...patch } : f)) });

  const setRoomCount = (i, n) => {
    const rooms = form.floors[i].rooms;
    setFloor(i, {
      rooms: n > rooms.length ? [...rooms, newRoom(rooms.length + 1)] : rooms.slice(0, n),
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await request(isEdit ? `/properties/${propertyId}` : "/properties", {
        method: isEdit ? "PUT" : "POST",
        json: form,
      });
      navigate(`/houses/${result.property._id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete ${form.name} and all its saved bills? This can't be undone.`)) return;
    setBusy(true);
    try {
      await request(`/properties/${propertyId}`, { method: "DELETE" });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <header className="app-header">
        <p className="crumbs"><Link to={isEdit ? `/houses/${propertyId}` : "/dashboard"}>← Back</Link></p>
        <h1>{isEdit ? "Edit house" : "Add a house"}</h1>
      </header>

      <section className="card">
        <label className="field">
          <span className="field-label">House name</span>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Gomti Nagar house"
            required
          />
        </label>
        <label className="field">
          <span className="field-label">Address <span className="hint inline">optional</span></span>
          <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </label>
        <label className="field">
          <span className="field-label">Electricity account number <span className="hint inline">optional</span></span>
          <input
            value={form.accountNumber}
            onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
            placeholder="Filled in from the first bill"
          />
          <span className="hint">Used to warn you if a bill for another connection is uploaded here.</span>
        </label>
      </section>

      {form.floors.map((floor, i) => (
        <section className="card" key={floor.key}>
          <div className="card-head">
            <input
              className="title-input"
              aria-label="Floor name"
              value={floor.name}
              onChange={(e) => setFloor(i, { name: e.target.value })}
            />
            {form.floors.length > 1 && (
              <button
                type="button"
                className="link-button danger"
                onClick={() => setForm({ ...form, floors: form.floors.filter((_, j) => j !== i) })}
              >
                Remove
              </button>
            )}
          </div>

          <div className="two-col">
            <label className="field">
              <span className="field-label">Tenant name</span>
              <input value={floor.tenantName} onChange={(e) => setFloor(i, { tenantName: e.target.value })} placeholder="Leave empty if vacant" />
            </label>
            <label className="field">
              <span className="field-label">Tenant phone</span>
              <input type="tel" inputMode="tel" value={floor.tenantPhone} onChange={(e) => setFloor(i, { tenantPhone: e.target.value })} />
            </label>
          </div>

          <Stepper label="Rooms" value={floor.rooms.length} min={1} max={20} onChange={(n) => setRoomCount(i, n)} />
          <Stepper label="Kitchens" value={floor.kitchens} min={0} max={5} onChange={(n) => setFloor(i, { kitchens: n })} />
          <Stepper label="Bathrooms" value={floor.bathrooms} min={0} max={10} onChange={(n) => setFloor(i, { bathrooms: n })} />
          <p className="hint">
            Taxes and fixed charges are shared by the number of rooms in use, so a floor with fewer rooms
            pays less. You can mark rooms as empty when you split a bill.
          </p>
        </section>
      ))}

      <button
        type="button"
        className="btn btn-secondary"
        onClick={() => setForm({ ...form, floors: [...form.floors, newFloor(form.floors.length)] })}
        disabled={form.floors.length >= 20}
      >
        Add a floor
      </button>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <button className="btn btn-primary" disabled={busy}>
        {busy && <span className="spinner" aria-hidden="true" />}
        {isEdit ? "Save changes" : "Add house"}
      </button>

      {isEdit && (
        <button type="button" className="btn btn-danger" onClick={remove} disabled={busy}>
          Delete this house
        </button>
      )}
    </form>
  );
}

export default PropertyForm;
