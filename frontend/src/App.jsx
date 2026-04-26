import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

function App() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [supportedModels, setSupportedModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState("");

  const canSubmit = useMemo(() => Boolean(file) && !loading, [file, loading]);

  useEffect(() => {
    const fetchSupportedModels = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/api/supported-models`);
        const models = response?.data?.models || [];
        const defaultModel = response?.data?.defaultModel || models[0] || "";

        setSupportedModels(models);
        setSelectedModel(defaultModel);
      } catch (fetchError) {
        setSupportedModels(["gpt-4o-mini"]);
        setSelectedModel("gpt-4o-mini");
      }
    };

    fetchSupportedModels();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!file) {
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    if (selectedModel) {
      formData.append("model", selectedModel);
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/extract`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setResult(response.data);
    } catch (requestError) {
      const message =
        requestError?.response?.data?.error ||
        requestError?.response?.data?.details ||
        requestError.message ||
        "Request failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const resultMeta = useMemo(() => {
    if (!result) {
      return [];
    }

    return [
      { label: "File", value: result.fileName || "-" },
      { label: "Report Type", value: result.reportType || "-" },
      { label: "Summary Provider", value: result.summaryProvider || "-" },
      { label: "Model Used", value: result.modelUsed || "Fallback summary" }
    ];
  }, [result]);

  return (
    <main className="page">
      <section className="shell">
        <header className="hero">
          <p className="hero-badge">AI-powered PDF processing</p>
          <h1>Smart Report Extractor</h1>
          <p className="subtitle">
            Upload a PDF report to extract typed fields and generate a plain-English summary in seconds.
          </p>
        </header>

        <section className="card">
          <form onSubmit={handleSubmit} className="upload-form">
            <div className="field">
              <label htmlFor="pdf" className="field-label">
                PDF file
              </label>
              <input
                id="pdf"
                className="input"
                type="file"
                accept="application/pdf"
                onChange={(event) => setFile(event.target.files?.[0] || null)}
              />
              <p className="field-hint">{file ? `Selected: ${file.name}` : "Choose a report PDF (max 10MB)."}</p>
            </div>

            <div className="field">
              <label htmlFor="model" className="field-label">
                LLM model
              </label>
              <select
                id="model"
                className="input"
                value={selectedModel}
                onChange={(event) => setSelectedModel(event.target.value)}
              >
                {supportedModels.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
              <p className="field-hint">Select one of the supported models from backend.</p>
            </div>

            <button className="primary-btn" type="submit" disabled={!canSubmit}>
              {loading ? "Processing..." : "Extract Report"}
            </button>
          </form>

          {error ? <p className="alert error">{error}</p> : null}
        </section>

        {result ? (
          <section className="card result">
            <h2>Extraction Result</h2>

            <div className="meta-grid">
              {resultMeta.map((item) => (
                <article className="meta-item" key={item.label}>
                  <p className="meta-label">{item.label}</p>
                  <p className="meta-value">{item.value}</p>
                </article>
              ))}
            </div>

            <section className="result-block">
              <h3>Summary</h3>
              <p className="summary">{result.summary}</p>
            </section>

            <section className="result-block">
              <h3>Extracted Fields</h3>
              <pre>{JSON.stringify(result.fields, null, 2)}</pre>
            </section>

            {result.warning ? <p className="alert warning">Warning: {result.warning}</p> : null}
          </section>
        ) : (
          <section className="card empty-state">
            <h2>No Report Processed Yet</h2>
            <p>Upload a PDF and click “Extract Report” to view fields and summary here.</p>
          </section>
        )}
      </section>
    </main>
  );
}

export default App;
