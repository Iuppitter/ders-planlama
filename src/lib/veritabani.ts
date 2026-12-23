import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

export function istemciOlustur(url = process.env.DATABASE_URL ?? "file:./dev.db") {
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });
}

// Geliştirmede her kod değişikliğinde yeni bağlantı açılmasını önler.
const genel = globalThis as typeof globalThis & {
  veritabani?: ReturnType<typeof istemciOlustur>;
};

export const veritabani = genel.veritabani ?? istemciOlustur();

if (process.env.NODE_ENV !== "production") genel.veritabani = veritabani;
