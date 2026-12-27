import { useEffect, useState } from "react";
import { request } from "../api";

const PROVIDER_IDS = ["auto", "gemini", "groq", "claude"];

// The first version of the site saved this with quotes around it ("auto" in
// JSON), so strip them, and fall back to auto for anything unrecognised.
const loadProvider = () => {
  try {
    const saved = (localStorage.getItem("provider") || "").replace(/"/g, "");
    return PROVIDER_IDS.includes(saved) ? saved : "auto";
  } catch {
    return "auto";
  }
};

// Picks the bill PDF and has the backend read it. Calls onRead with the result.
function UploadBill({ onRead }) {
  const [file, setFile] = useState(null);
  const [providers, setProviders] = useState([]);
  const [provider, setProvider] = useState(loadProvider);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    request("/providers")
      .then((result) => setProviders(result.providers))
      .catch(() => setProviders([]));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("provider", provider);
    } catch {}
  }, [provider]);

  const submit = async (e) => {
    e.preventDefault();
    if (!file) return setError("Choose the bill PDF first.");

    setLoading(true);
    setError(null);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("provider", provider);

    try {
      await onRead(await request("/upload-bill", { method: "POST", body: formData, repeatable: true }));
    } catch (err) {
      setError(err.message || "Could not read the bill. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <form className="card" onSubmit={submit}>
        <label className={`file-picker${file ? " has-file" : ""}`}>
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => {
              setFile(e.target.files[0] || null);
              setError(null);
            }}
          />
          <svg viewBox="0 0 24 24" aria-hidden="true" className="file-icon">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3" />
          </svg>
          <span className="file-name">{file ? file.name : "Choose bill PDF"}</span>
          <span className="hint">{file ? "Tap to choose a different file" : "The PDF from UPPCL / MVVNL"}</span>
        </label>

        <label className="field">
          <span className="field-label">Read with</span>
          <select value={provider} onChange={(e) => setProvider(e.target.value)}>
            <option value="auto">Auto (Gemini → Groq → Claude)</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id} disabled={!p.available}>
                {p.label}{p.available ? "" : " – no API key"}
              </option>
            ))}
          </select>
        </label>

        <button className="btn btn-primary" disabled={loading}>
          {loading && <span className="spinner" aria-hidden="true" />}
          {loading ? "Reading bill…" : "Read bill"}
        </button>
        {loading && (
          <p className="hint center">
            This usually takes 5–15 seconds, or up to a minute if the app hasn't been used for a while.
          </p>
        )}
      </form>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
    </>
  );
}

export default UploadBill;
