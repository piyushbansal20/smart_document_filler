import { startParseWorker, startFillWorker } from "../src/lib/queue/workers";

console.log("Starting workers...");
const parseWorker = startParseWorker();
const fillWorker = startFillWorker();
console.log("Parse worker started");
console.log("Fill worker started");

process.on("SIGTERM", async () => {
  await parseWorker.close();
  await fillWorker.close();
  process.exit(0);
});

process.on("SIGINT", async () => {
  await parseWorker.close();
  await fillWorker.close();
  process.exit(0);
});
