import { initDatabase } from '../src/db/init.js';
import { config } from '../src/config.js';

try {
  const name = await initDatabase();
  console.log(
    `[db:init] Database "${name}" is ready on ${config.db.host}:${config.db.port} (table: todos)`
  );
  process.exit(0);
} catch (error) {
  console.error('[db:init] Failed to initialize database:', error.message);
  console.error(
    `[db:init] Check that MariaDB/MySQL is running and that DB_HOST/DB_PORT/DB_USER/DB_PASSWORD in .env are correct.`
  );
  process.exit(1);
}
