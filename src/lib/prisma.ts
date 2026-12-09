import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const dbUrl = process.env.DATABASE_URL
  ? process.env.DATABASE_URL.includes('connection_limit')
    ? process.env.DATABASE_URL
    : `${process.env.DATABASE_URL}${process.env.DATABASE_URL.includes('?') ? '&' : '?'}connection_limit=5`
  : undefined;

const basePrisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: dbUrl ? { db: { url: dbUrl } } : undefined,
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

// Enforce append-only invariant on AuditLog: updates, deletes, and upserts are blocked
basePrisma.$use(async (params, next) => {
  if (params.model === 'AuditLog') {
    if (['update', 'updateMany', 'delete', 'deleteMany', 'upsert'].includes(params.action)) {
      throw new Error(`AuditLog is append-only: ${params.action} operations are prohibited.`);
    }
  }
  return next(params);
});

export const prisma = basePrisma;

globalForPrisma.prisma = prisma;
