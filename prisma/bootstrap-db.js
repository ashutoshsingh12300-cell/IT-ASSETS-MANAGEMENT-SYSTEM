const { execSync } = require('child_process');
const { PrismaClient } = require('@prisma/client');

async function run() {
  // Run automatic schema push & initial seed on Vercel deployments
  if (!process.env.VERCEL && !process.env.FORCE_DB_BOOTSTRAP) {
    console.log('[Bootstrap] Non-Vercel build detected; skipping remote db push.');
    return;
  }

  const rawDbUrl = process.env.DATABASE_URL || '';
  const directUrl =
    rawDbUrl.startsWith('prisma+') && process.env.POSTGRES_URL
      ? process.env.POSTGRES_URL
      : rawDbUrl;

  if (!directUrl) {
    console.log('[Bootstrap] DATABASE_URL not set; skipping db push and seed.');
    return;
  }

  const childEnv = { ...process.env, DATABASE_URL: directUrl };

  console.log('[Bootstrap] Syncing Prisma schema to Vercel Postgres...');
  execSync('node node_modules/prisma/build/index.js db push --skip-generate', {
    stdio: 'inherit',
    env: childEnv,
  });

  const prisma = new PrismaClient({
    datasources: { db: { url: directUrl } },
  });

  try {
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      console.log('[Bootstrap] Empty database detected (0 users). Running initial seed...');
      execSync('node node_modules/tsx/dist/cli.mjs prisma/seed.ts', {
        stdio: 'inherit',
        env: childEnv,
      });
    } else {
      console.log(`[Bootstrap] Database already has ${userCount} users; skipping seed.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

run().catch((err) => {
  console.error('[Bootstrap] Database bootstrap failed:', err);
  process.exit(1);
});
