/**
 * Environment loader that prioritizes system environment variables over `.env`
 * values so explicit runtime overrides win over local defaults.
 */
import fs from "fs";
import path from "path";

const envPath = path.resolve(process.cwd(), ".env");

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  const lines = envContent.split("\n");

  lines.forEach((line) => {
    if (!line || line.trim().startsWith("#")) return;

    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim().replace(/^["']|["']$/g, "");

      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  });
}

const mappings = [
  ["VITE_APP_ID", "EXPO_PUBLIC_APP_ID"],
  ["OWNER_OPEN_ID", "EXPO_PUBLIC_OWNER_OPEN_ID"],
  ["OWNER_NAME", "EXPO_PUBLIC_OWNER_NAME"],
];

for (const [systemVar, expoVar] of mappings) {
  if (process.env[systemVar] && !process.env[expoVar]) {
    process.env[expoVar] = process.env[systemVar];
  }
}
