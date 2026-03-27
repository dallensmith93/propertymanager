import "dotenv/config";
import cors from "cors";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registerRequestRoutes } from "./routes/requests.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT ?? 8787);

app.use(cors({ origin: true }));
app.use(express.json({ limit: "2mb" }));

registerRequestRoutes(app);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "amc-api" });
});

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal error" });
});

app.listen(port, () => {
  console.log(`AMC API listening on http://localhost:${port}`);
});
