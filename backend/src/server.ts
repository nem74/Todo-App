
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

app.set("trust proxy", 1); 



// Start server
app.listen(config.port, () => {
  console.log(`Server running at http://localhost:${config.port}`);
});
