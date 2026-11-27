import { recoverStaleProvisioningJobs, processProvisioningQueue } from "../business-logic/orders/provisioning-worker";

const POLL_INTERVAL_MS = 1_000;
let stopping = false;

function stop() {
  stopping = true;
}

process.on("SIGINT", stop);
process.on("SIGTERM", stop);

async function run() {
  const recoveredJobs = await recoverStaleProvisioningJobs();

  if (recoveredJobs > 0) {
    console.info(`Recovered ${recoveredJobs} stale provisioning job(s).`);
  }

  while (!stopping) {
    await processProvisioningQueue();

    if (!stopping) {
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    }
  }
}

void run().catch((error: unknown) => {
  console.error("Provisioning worker stopped unexpectedly.", error);
  process.exitCode = 1;
});
