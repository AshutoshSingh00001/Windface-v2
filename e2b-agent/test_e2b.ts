import 'dotenv/config';
import { Sandbox } from '@e2b/desktop';

async function test() {
  console.log('Spawning...');
  try {
    const desktop = await Sandbox.create();
    console.log('Success!', desktop.stream?.getUrl?.());
    await desktop.kill();
  } catch (e) {
    console.error('Error:', e);
  }
}
test();
