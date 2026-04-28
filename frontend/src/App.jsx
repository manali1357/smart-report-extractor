import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

function formatFieldName(key) {
  return key
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function FieldsTable({ fields }) {
  const entries = Object.entries(fields).filter(
    ([key]) => key !== "reportType" && key !== "confidence"
  );

  if (entries.length === 0) {
    return <p className="empty-fields">No structured fields were extracted.</p>;
  }

  return (
    <table className="fields-table">
      <thead>
        <tr>
          <th>Field</th>
          <th>Value</th>
        </tr>
      </thead>
      <tbody>
        {entries.map(([key, value]) => (
          <tr key={key}>
            <td className="field-name">{formatFieldName(key)}</td>
            <td className="field-value">{typeof value === "object" ? JSON.stringify(value) : String(value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function App() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState([]);
  const [supportedModels, setSupportedModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState("");

  const canSubmit = useMemo(() => files.length > 0 && !loading, [files, loading]);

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
    if (files.length === 0) {
      return;
    }

    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    if (selectedModel) {
      formData.append("model", selectedModel);
    }

    setLoading(true);
    setError("");
    setResults([]);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/extract`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setResults(response.data.results || []);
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

  const handleFileChange = (event) => {
    const selected = event.target.files;
    if (selected) {
      setFiles(Array.from(selected));
    }
  };

  return (
    <main className="page">
      <section className="shell">
        <header className="hero">
          <p className="hero-badge">AI-powered PDF processing</p>
          <h1>Smart Report Extractor</h1>
          <p className="subtitle">
            Upload one or more PDF reports to extract typed fields and generate a plain-English summary per document.
          </p>
        </header>

        <section className="card">
          <form onSubmit={handleSubmit} className="upload-form">
            <div className="field">
              <label htmlFor="pdf" className="field-label">
                PDF files
              </label>
              <input
                id="pdf"
                className="input"
                type="file"
                accept="application/pdf"
                multiple
                onChange={handleFileChange}
              />
              <p className="field-hint">
                {files.length > 0
                  ? `Selected: ${files.map((f) => f.name).join(", ")}`
                  : "Choose one or more report PDFs (max 10MB each)."}
              </p>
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
              {loading ? "Processing..." : `Extract Report${files.length > 1 ? "s" : ""}`}
            </button>
          </form>

          {error ? <p className="alert error">{error}</p> : null}
        </section>

        {results.length > 0 ? (
          results.map((result, index) => (
            <section className="card result" key={index}>
              <h2>
                {results.length > 1
                  ? `Result ${index + 1} of ${results.length}`
                  : "Extraction Result"}
              </h2>

              {result.error ? (
                <p className="alert error">{result.fileName}: {result.error}</p>
              ) : (
                <>
                  <div className="meta-grid">
                    <article className="meta-item">
                      <p className="meta-label">File</p>
                      <p className="meta-value">{result.fileName || "-"}</p>
                    </article>
                    <article className="meta-item">
                      <p className="meta-label">Report Type</p>
                      <p className="meta-value">{formatFieldName(result.reportType || "-")}</p>
                    </article>
                    <article className="meta-item">
                      <p className="meta-label">Summary Provider</p>
                      <p className="meta-value">{result.summaryProvider || "-"}</p>
                    </article>
                    <article className="meta-item">
                      <p className="meta-label">Model Used</p>
                      <p className="meta-value">{result.modelUsed || "Fallback"}</p>
                    </article>
                  </div>

                  <section className="result-block">
                    <h3>Summary</h3>
                    <p className="summary">{result.summary}</p>
                  </section>

                  <section className="result-block">
                    <h3>Extracted Fields</h3>
                    <FieldsTable fields={result.fields} />
                  </section>

                  {result.warning ? (
                    <p className="alert warning">Warning: {result.warning}</p>
                  ) : null}
                </>
              )}
            </section>
          ))
        ) : (
          <section className="card empty-state">
            <h2>No Report Processed Yet</h2>
            <p>Upload one or more PDFs and click "Extract Report" to view fields and summary here.</p>
          </section>
        )}
      </section>
    </main>
  );
}

export default App;
