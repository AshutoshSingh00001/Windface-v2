import 'dotenv/config';
import process from 'node:process';
import { runAgentStep } from './agent';
import { Sandbox } from '@e2b/desktop';

const task = process.argv[2] || "Open the terminal, write a python script that prints 'Hello World', run it, and then open the file explorer to show me the file.";

async function main() {
  const desktop = await Sandbox.create();
  if (desktop.stream) await desktop.stream.start();
  // Using dummy chatId for CLI testing
  await runAgentStep(desktop, 12345, task, { stop: false });
  await desktop.kill();
}

main().catch(console.error);

