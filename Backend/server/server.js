import "./env.js";
import express from "express";
import cors from "cors";
import { authHandler } from "./auth.js";
import { ensureRoastsTable } from "./db.js";
import roastRouter from "./routes/roast.js";

const app = express();
const PORT = process.env.PORT || 3001;
const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://frontend-eta-amber-39.vercel.app",
  "https://frontend-dpik.vercel.app",
]);

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  }),
);
app.use("/api/auth/*", authHandler);
app.use(express.json({ limit: "32kb" }));
app.use("/api", roastRouter);

app.use((error, req, res, next) => {
  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body must be valid JSON." });
  }
  if (error?.type === "entity.too.large") {
    return res.status(413).json({ error: "Resume text is too large." });
  }
  console.error(error);
  return res.status(500).json({ error: "Failed to generate a roast." });
});

ensureRoastsTable()
  .catch((error) => {
    console.error(error);
  })
  .finally(() => {
    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  });
