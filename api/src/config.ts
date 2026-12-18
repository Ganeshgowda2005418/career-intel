import "dotenv/config";

function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const MONGO_URL = need("MONGO_URL");
export const JWT_SECRET = need("JWT_SECRET");
export const ML_URL = process.env.ML_URL ?? "http://127.0.0.1:8000";
export const PORT = Number(process.env.PORT ?? 4000);
