import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { request } from "../api";
import BillDetails from "../components/BillDetails";
import FloorsEditor from "../components/FloorsEditor";
import SplitSummary from "../components/SplitSummary";
import UploadBill from "../components/UploadBill";
import { prettyDate, toIso } from "../lib/format";
import { canSplit, splitBill } from "../lib/splitBill";

// Inputs per floor: meter units and the rooms in use. A saved bill's values win;
// floors added since then start from the house's current setup.
const entriesFor = (property, savedBill) => {
  const saved = new Map((savedBill?.floors || []).map((f) => [f.floorId, f]));
  return Object.fromEntries(
    property.floors.map((f) => {
      const s = saved.get(f.id);
      return [
        f.id,
        s
          ? { units: s.units || "", roomIds: s.roomsInUse }
          : { units: "", roomIds: f.rooms.filter((r) => r.inUse).map((r) => r.id) },
      ];
    })
  );
};

const snapshot = (entries, carryIn) =>
  JSON.stringify([
    Object.entries(entries)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, e]) => [id, Number(e.units) || 0, [...e.roomIds].sort()]),
    Number(carryIn) || 0,
  ]);

const digits = (value) => String(value || "").replace(/\D/g, "");

function BillPage() {
  const { propertyId, billIso } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [bill, setBill] = useState(null); // the numbers read from the PDF
  const [readBy, setReadBy] = useState(null);
  const [entries, setEntries] = useState({});
  const [carryIn, setCarryIn] = useState("");
  const [previous, setPrevious] = useState(null);
  const [saved, setSaved] = useState(null); // the saved record, if any
  const [savedSnapshot, setSavedSnapshot] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [saveState, setSaveState] = useState({ status: "idle" });

  const showSaved = (record, prop) => {
    setBill(record.bill);
    setReadBy(record.readBy);
    setSaved(record);
    const e = entriesFor(prop, record);
    setEntries(e);
    setCarryIn(record.carryInUnits || "");
    setSavedSnapshot(snapshot(e, record.carryInUnits));
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { property: prop } = await request(`/properties/${propertyId}`);
        if (cancelled) return;
        setProperty(prop);
        if (billIso) {
          const result = await request(`/properties/${propertyId}/bills/${billIso}`);
          if (cancelled) return;
          setPrevious(result.previous);
          showSaved(result.bill, prop);
        }
      } catch (err) {
        if (!cancelled) setLoadError(err.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [propertyId, billIso]);

  const onRead = async (result) => {
    const context = await request(
      `/properties/${propertyId}/bills/context?billDate=${encodeURIComponent(result.data.billDate || "")}`
    );
    setPrevious(context.previous);
    setSaveState({ status: "idle" });
    if (context.current) {
      // Already saved: keep the saved inputs, but show what was just read.
      showSaved({ ...context.current, bill: result.data }, property);
    } else {
      setSaved(null);
      setSavedSnapshot(null);
      setEntries(entriesFor(property, null));
      setCarryIn(context.previous?.carryOutUnits || "");
    }
    setBill(result.data);
    setReadBy({ provider: result.provider, model: result.model, warnings: result.warnings });
  };

  const splitFloors = useMemo(
    () =>
      property && bill
        ? property.floors.map((f) => ({ id: f.id, units: entries[f.id]?.units, roomsInUse: entries[f.id]?.roomIds.length || 0 }))
        : [],
    [property, bill, entries]
  );
  const split = useMemo(
    () => (bill && canSplit(bill) && splitFloors.some((f) => f.roomsInUse > 0) ? splitBill(bill, splitFloors, carryIn) : null),
    [bill, splitFloors, carryIn]
  );

  if (loadError) return <div className="alert alert-error" role="alert">{loadError}</div>;
  if (!property) return <p className="muted center">Loading…</p>;

  const isSaved = savedSnapshot !== null && savedSnapshot === snapshot(entries, carryIn);
  const iso = bill && toIso(bill.billDate);
  const accountMismatch =
    bill && property.accountNumber && bill.accountNumber && digits(bill.accountNumber) !== digits(property.accountNumber);

  const save = async () => {
    setSaveState({ status: "saving" });
    try {
      const result = await request(`/properties/${propertyId}/bills/${iso}`, {
        method: "PUT",
        json: {
          bill,
          readBy,
          floors: split.floors.map((f) => ({ ...f, floorId: f.id, roomsInUse: entries[f.id].roomIds })),
          rate: split.rate,
          taxes: split.taxes,
          overcharge: split.overcharge,
          waterUnits: split.waterUnits,
          carryInUnits: split.carryIn,
          carryOutUnits: split.carryOutUnits,
          totalShares: split.totalShares,
        },
      });
      setSaved(result.bill);
      setSavedSnapshot(snapshot(entries, carryIn));
      setSaveState({ status: "idle" });
      if (billIso !== iso) navigate(`/houses/${propertyId}/bills/${iso}`, { replace: true });
    } catch (err) {
      setSaveState({ status: "error", message: err.message });
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete the ${prettyDate(saved.billDate)} bill? This can't be undone.`)) return;
    try {
      await request(`/properties/${propertyId}/bills/${saved.billIso}`, { method: "DELETE" });
      navigate(`/houses/${propertyId}`);
    } catch (err) {
      setSaveState({ status: "error", message: err.message });
    }
  };

  return (
    <>
      <header className="app-header">
        <p className="crumbs"><Link to={`/houses/${propertyId}`}>← {property.name}</Link></p>
        <h1>{saved ? `Bill · ${prettyDate(saved.billDate)}` : "Upload a bill"}</h1>
      </header>

      {!billIso && <UploadBill onRead={onRead} />}

      {bill && (
        <>
          {accountMismatch && (
            <div className="alert alert-warn">
              This bill is for account {bill.accountNumber}, but {property.name} is set up with account{" "}
              {property.accountNumber}. Check you picked the right house.
            </div>
          )}
          {!billIso && saved && (
            <div className="alert alert-info">This bill was saved before. Saving again updates it.</div>
          )}

          <BillDetails data={bill} meta={readBy} />

          {canSplit(bill) ? (
            <>
              <FloorsEditor
                floors={property.floors}
                entries={entries}
                onChange={(floorId, patch) => setEntries({ ...entries, [floorId]: { ...entries[floorId], ...patch } })}
                carryIn={carryIn}
                onCarryInChange={setCarryIn}
                previous={previous}
                split={split}
                billedUnits={bill.netBilledUnits}
              />

              {split && split.floorTotal > 0 ? (
                <>
                  <SplitSummary
                    bill={bill}
                    floors={property.floors}
                    split={split}
                    saved={isSaved ? saved : null}
                    propertyId={propertyId}
                    onPaidChange={setSaved}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={save}
                    disabled={isSaved || saveState.status === "saving" || !iso}
                  >
                    {saveState.status === "saving" && <span className="spinner" aria-hidden="true" />}
                    {saveState.status === "saving" ? "Saving…" : isSaved ? "Saved ✓" : saved ? "Save changes" : "Save this bill"}
                  </button>
                  {!iso && <p className="field-error">The bill date couldn't be read, so this bill can't be saved.</p>}
                  {saveState.status === "error" && <p className="field-error" role="alert">{saveState.message}</p>}
                  {!isSaved && saveState.status !== "error" && iso && (
                    <p className="hint center">Saving records the split, lets you mark who has paid, and carries any extra units to the next bill.</p>
                  )}
                </>
              ) : (
                !split && <div className="alert alert-warn">Mark at least one room as in use to split the bill.</div>
              )}
            </>
          ) : (
            <div className="alert alert-error">
              The units, energy charges or payable amount couldn't be read from this bill, so it can't be
              split. Try reading it again with another model.
            </div>
          )}

          {saved && billIso && (
            <button type="button" className="btn btn-danger" onClick={remove}>Delete this bill</button>
          )}
        </>
      )}
    </>
  );
}

export default BillPage;
