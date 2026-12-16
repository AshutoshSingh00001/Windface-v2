import 'dotenv/config';
import { Sandbox } from '@e2b/desktop';

async function main() {
  console.log('Listing active E2B sandboxes...');
  try {
    // @ts-ignore
    const paginator = await Sandbox.list();
    // @ts-ignore
    const items = await paginator.nextItems();
    console.log('Items found:', items.length);
    for (const sb of items) {
      console.log(`Killing ${sb.sandboxId}...`);
      await Sandbox.kill(sb.sandboxId);
    }
    console.log('All sandboxes closed.');
  } catch (err: any) {
    console.error('Error closing sandboxes:', err.message);
  }
}

main();
