const EmbeddedPostgres = require('embedded-postgres').default;
const path = require('path');
const os = require('os');

const dbDir = path.join(os.homedir(), '.local-pgdata');
const ep = new EmbeddedPostgres({
  databaseDir: dbDir,
  port: 5432,
  user: 'postgres',
  password: 'password',
  persistent: true,
  onLog: (msg) => console.log('[Postgres]', msg),
  onError: (err) => console.error('[Postgres Err]', err)
});

async function main() {
  try {
    await ep.initialise();
  } catch (e) {
    // Already initialised
  }
  await ep.start();
  console.log('[Postgres] PostgreSQL is running on port 5432.');

  try {
    await ep.createDatabase('it_asset_db');
    console.log('[Postgres] Database "it_asset_db" is ready.');
  } catch (err) {
    // Database may already exist
    console.log('[Postgres] Database "it_asset_db" already exists or ready.');
  }

  // Keep process alive
  setInterval(() => {}, 1000 * 60 * 60);
}

main().catch(err => {
  console.error('[Postgres] Fatal error:', err);
  process.exit(1);
});
