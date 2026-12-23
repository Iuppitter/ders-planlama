import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // env() yerine process.env: .env yokken de `prisma generate` çalışsın.
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  },
});
