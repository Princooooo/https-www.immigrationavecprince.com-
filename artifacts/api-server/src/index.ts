import app from "./app";
import { logger } from "./lib/logger";
import { seedServices } from "./lib/seed";
import { startReminderScheduler } from "./lib/reminders";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function start(): Promise<void> {
  try {
    // The service catalogue (prices in FCFA) must match code before we serve
    // traffic; starting with stale rows would show wrong prices and undercharge
    // via Stripe. Treat a seed failure as fatal so a deploy cannot run stale.
    await seedServices();
  } catch (err) {
    logger.error(
      { err },
      "Failed to seed service catalogue; refusing to start",
    );
    process.exit(1);
  }

  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }

    logger.info({ port }, "Server listening");

    // Start the 24h-before reminder sweep once the server is up.
    startReminderScheduler();
  });
}

void start();
