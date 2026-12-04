import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not defined in environment variables.");
}

const databaseUrl = new URL(connectionString);
// Preserve node-postgres's current certificate and hostname verification for Neon.
if (
  databaseUrl.hostname.endsWith(".neon.tech") &&
  databaseUrl.searchParams.get("sslmode") === "require" &&
  !databaseUrl.searchParams.has("uselibpqcompat")
) {
  databaseUrl.searchParams.set("sslmode", "verify-full");
}

const adapter = new PrismaPg({ connectionString: databaseUrl.toString() });

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
