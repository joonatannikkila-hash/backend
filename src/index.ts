import express from "express";

type Task = {
  id: string;
  text: string;
  type: string;
};

let cachedTasks: Task[] | null = null;
let lastFetchTime: number | null = null;

const app = express();
const PORT = 3001;

const SHEET_ID = "1o38RygoSXUvqHANYcXyomK_MwnA6ZueSaBqFRvMredo";
const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;

app.get("/", (_req, res) => {
  res.send("BACKEND OK");
});

app.get("/api/tasks", async (_req, res) => {
  try {
    if (cachedTasks) {
      console.log("Tasks served from cache"); 
      return res.json(cachedTasks);
    }
    console.log("Tasks fetched from Sheets"); 


    const response = await fetch(SHEET_URL);
    const csv = await response.text();

    const lines = csv.trim().split("\n");

    const tasks: Task[] = lines
      .slice(1)
      .map((line) => {
        const values = line.split(",");

        if (values.length < 3) {
          return null;
        }

        return {
          id: values[0]?.trim(),
          text: values[1]?.trim(),
          type: values[2]?.trim(),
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

app.listen(PORT, "127.0.0.1", () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
