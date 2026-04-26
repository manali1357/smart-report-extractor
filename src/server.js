const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

const { loadConfig } = require("./config");
const { createExtractRouter } = require("./routes/extract");

dotenv.config();

const config = loadConfig();
const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    env: config.nodeEnv
  });
});

app.use("/api", createExtractRouter({ config }));

app.use((err, req, res, next) => {
  if (err && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      error: `File is too large. Max allowed size is ${Math.round(config.maxFileSizeBytes / (1024 * 1024))}MB.`
    });
  }

  return res.status(500).json({
    error: "Unhandled server error",
    details: err?.message || "unknown"
  });
});

app.listen(config.port, () => {
  console.log(`Smart Report Extractor API running on http://localhost:${config.port}`);
});
