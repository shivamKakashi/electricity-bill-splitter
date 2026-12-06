import { useState } from "react";
import { Link } from "react-router-dom";
import { APP_NAME, Logo, ThemePicker } from "../components/Brand";
import { HouseIllustration, Icon } from "../components/Illustrations";
import { money, units } from "../lib/format";
import { splitBill } from "../lib/splitBill";

// A real October 2026 bill: 362 units, ₹2,281 payable.
const DEMO_BILL = {
  netBilledUnits: 362, energyCharges: 2128, demandCharges: 165, electricityDuty: 108.64,
  excessDemandPenalty: 0, fppaSurcharge: -120.15, otherCharges: 0, payableAmount: 2281,
};
const DEMO_FLOORS = [
  { id: "second", name: "Second floor", units: 40, rooms: ["Room 1"] },
  { id: "first", name: "First floor", units: 200, rooms: ["Room 1", "Room 2"] },
  { id: "ground", name: "Ground floor", units: 100, rooms: ["Room 1", "Room 2"] },
];

function Demo() {
  const [empty, setEmpty] = useState(() => new Set(["first:Room 2"]));
  const toggle = (key) => {
    const next = new Set(empty);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setEmpty(next);
  };

  const floors = DEMO_FLOORS.map((f) => ({
    ...f,
    roomsInUse: f.rooms.filter((r) => !empty.has(`${f.id}:${r}`)).length,
  }));
  const split = splitBill(DEMO_BILL, floors, 0);
  const shares = new Map(split.floors.map((f) => [f.id, f]));

  return (
    <div className="card demo-card">
      <div className="demo-head">
        <span>
          <strong>Bill of 9 Oct 2026</strong>
          <span className="hint">{units(DEMO_BILL.netBilledUnits)} units · {money(DEMO_BILL.payableAmount)}</span>
        </span>
        <span className="chip chip-ok">{split.roomsInUse} rooms in use</span>
      </div>

      <ul className="demo-floors">
        {floors.map((f) => {
          const share = shares.get(f.id);
          return (
            <li key={f.id}>
              <div className="demo-floor-info">
                <strong>{f.name}</strong>
                <span className="hint">{f.roomsInUse ? `${units(f.units)} units on its meter` : "Empty: pays nothing"}</span>
                <span className="chips">
                  {f.rooms.map((r) => {
                    const key = `${f.id}:${r}`;
                    const on = !empty.has(key);
                    return (
                      <button key={key} type="button" className={`chip-toggle${on ? " on" : ""}`} aria-pressed={on} onClick={() => toggle(key)}>
                        {on ? "✓ " : ""}{r}
                      </button>
                    );
                  })}
                </span>
              </div>
              <span className="demo-share">
                <span className="share-amount">{money(share.share)}</span>
                {share.occupied && <span className="hint">taxes {money(share.taxShare)}</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="hint">
        Taxes and charges of {money(split.taxes)} are shared by the {split.roomsInUse} rooms in use. Water pump units are
        shared equally by the floors that have tenants.
      </p>
    </div>
  );
}

const STEPS = [
  { icon: "upload", title: "Upload the bill", text: "Pick the PDF from UPPCL or MVVNL. AI reads every number, whatever the layout, and checks the totals add up." },
  { icon: "meter", title: "Enter each floor's meter", text: "Type the units from each floor's sub-meter and tap any room that was empty this month." },
  { icon: "share", title: "Send every tenant their share", text: "Each tenant gets a private link with their amount and how it was worked out. Mark them paid as the money comes in." },
];

const FEATURES = [
  { icon: "rooms", title: "Fair taxes by room", text: "A floor with one room pays less of the fixed charges than a floor with two rooms and a kitchen." },
  { icon: "empty", title: "Empty rooms don't pay", text: "Mark a room or a whole floor as empty, and its share moves to the rooms that are lived in." },
  { icon: "carry", title: "Meter differences carried over", text: "When the floor meters add up to more than the main meter, the extra is taken off next month's bill." },
  { icon: "paid", title: "Who has paid, at a glance", text: "Your dashboard shows what's still to collect across every house you rent out." },
  { icon: "scan", title: "Any bill layout", text: "Bills change their format every year or two. AI reads them anyway, and flags numbers that don't add up." },
  { icon: "share", title: "No app for tenants", text: "Tenants open a link on WhatsApp. No sign-up, and they only ever see their own floor." },
];

function Landing() {
  return (
    <div className="landing">
      <nav className="landing-nav">
        <Logo />
        <span className="landing-nav-actions">
          <ThemePicker />
          <Link to="/login" className="nav-link">Log in</Link>
        </span>
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">For homeowners with tenants on every floor</p>
          <h1>Split the electricity bill fairly, floor by floor.</h1>
          <p className="lead">
            Upload the bill, enter each floor's meter units, and {APP_NAME} works out what every tenant owes, with
            taxes shared by the rooms in use.
          </p>
          <div className="cta-row">
            <Link to="/signup" className="btn btn-primary">Get started, it's free</Link>
            <a href="#demo" className="btn btn-secondary">Try the demo</a>
          </div>
        </div>
        <HouseIllustration className="hero-art" />
      </section>

      <section className="section">
        <h2>How it works</h2>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className="step">
              <span className="step-icon"><Icon name={s.icon} size={26} /></span>
              <span className="step-number">Step {i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section demo" id="demo">
        <div className="demo-copy">
          <h2>Try it: tap a room to mark it empty</h2>
          <p className="lead">
            A real bill for a house with two rooms and a kitchen on the ground and first floors, and one room on
            the second. One room on the first floor is empty. Watch the shares change as you tap.
          </p>
        </div>
        <Demo />
      </section>

      <section className="section">
        <h2>Fair to every tenant</h2>
        <div className="features">
          {FEATURES.map((f) => (
            <div key={f.title} className="feature">
              <span className="feature-icon"><Icon name={f.icon} /></span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="cta-band">
        <h2>Ready for this month's bill?</h2>
        <p>Set up your house in two minutes. Free while it's in early access.</p>
        <Link to="/signup" className="btn btn-primary">Create your account</Link>
      </section>

      <footer className="landing-footer">
        <Logo />
        <span className="hint">Fair electricity bills for every floor.</span>
        <ThemePicker />
      </footer>
    </div>
  );
}

export default Landing;
