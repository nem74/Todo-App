
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

import { config } from "./config";
import authRouter from "./routes/auth";
import listRouter from "./routes/list";
import itemRouter from "./routes/items";
import { errorHandler } from "./middleware/error";

const app = express();

// Middleware
app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true,
  })
);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", message: "To-Do API is running" });
});

// API routes
app.use("/api/auth", authRouter);
app.use("/api/lists", listRouter);
app.use("/api", itemRouter);

// Error handler must come after routes
app.use(errorHandler);

import path from "path";

app.set("trust proxy", 1); // required so secure cookies work behind Render's proxy

if (process.env.NODE_ENV === "production") {
  const dist = path.resolve(__dirname, "../../frontend/dist");
  app.use(express.static(dist));
  app.use((req, res, next) => {
    if (req.method === "GET" && !req.path.startsWith("/api")) {
      return res.sendFile(path.join(dist, "index.html"));
    }
    next();
  });
}

// Start server
app.listen(config.port, () => {
  console.log(`Server running at http://localhost:${config.port}`);
});
