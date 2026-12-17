import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  timeout: 90000,
  use: { baseURL: "http://127.0.0.1:5178", channel: "msedge" },
  webServer: {
    command: "..\\backend\\.venv\\Scripts\\python.exe ../backend/run.py",
    env: { PORT: "5178", FRESHKART_MODE: "test" },
    url: "http://127.0.0.1:5178/api/v1/health",
  },
});
