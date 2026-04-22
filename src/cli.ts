#!/usr/bin/env node

import { runCli } from "./cli-program";

async function main(): Promise<void> {
  const exitCode = await runCli(process.argv);
  process.exitCode = exitCode;
}

main().catch((error) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : "Unknown CLI bootstrap error"}\n`,
  );
  process.exitCode = 1;
});
