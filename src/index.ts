import express from "express";
import cors from "cors";
import { parse } from "csv-parse/sync";

type Task = {
  id: string;
  text: string;
  type: string;
};

let cachedTasks: Task[] | null = null;
let lastFetchTime: number | null = null;

const CACHE_TTL = 10 * 60 * 1000; // 10 min

const app = express();
app.use(cors());

const PORT = Number(process.env.PORT) || 3001;

const SHEET_ID = "1o38RygoSXUvqHANYcXyomK_MwnA6ZueSaBqFRvMredo";
const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;

app.get("/", (_req, res) => {
  res.send("BACKEND OK");
});

app.get("/tasks", async (_req, res) => {
  try {
    if (
      cachedTasks &&
      lastFetchTime &&
      Date.now() - lastFetchTime < CACHE_TTL
    ) {
      console.log("Tasks served from cache");
      return res.json(cachedTasks);
    }

    console.log("Tasks fetched from Sheets");

    const response = await fetch(SHEET_URL);
    const csv = await response.text();

    const records = parse(csv, {
      skip_empty_lines: true,
    });

    const tasks: Task[] = records
      .slice(1) // skip header row
      .map((row: string[]) => {
        const [id, text, type] = row;

        if (!id || !text || !type) return null;

        return {
          id: String(id).trim(),
          text: String(text).trim(),
          type: String(type).trim(),
        };
      })
      .filter((t): t is Task => t !== null);

    cachedTasks = tasks;
    lastFetchTime = Date.now();

    res.json(tasks);
  } catch (error) {
    console.error("TASK FETCH ERROR:", error);
    res.status(500).json({ error: "Failed to fetch tasks" });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend running on port ${PORT}`);
});
