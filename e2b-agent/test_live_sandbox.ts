import 'dotenv/config';
import { Sandbox } from '@e2b/desktop';
import { getComputerTools } from './src/tools/computer_use';
import { startHeartbeat, stopHeartbeat } from './src/telegram_bot';

async function testLiveSandbox() {
  console.log('Spawning live E2B Sandbox for verification...');
  const desktop = await Sandbox.create({ timeoutMs: 15 * 60 * 1000 });
  console.log('Sandbox spawned:', desktop.sandboxId);

  try {
    // 1. Verify heartbeat renewal works with real E2B server
    console.log('Testing heartbeat renewal on live sandbox...');
    await desktop.setTimeout(20 * 60 * 1000);
    console.log('✅ desktop.setTimeout(20 min) succeeded.');

    let imageBufferDelivered: Buffer | null = null;
    const tools = getComputerTools(desktop, async (buf: Buffer, caption?: string) => {
      console.log(`[Callback] onSendImage received ${buf.length} bytes, caption: "${caption}"`);
      imageBufferDelivered = buf;
    });

    // 2. Verify run_bash executes command > 60 seconds without timing out (default E2B timeout is 60s)
    console.log('Testing run_bash with a 65-second sleep (exceeding default 60s timeout)...');
    const startTime = Date.now();
    const sleepRes = await tools.run_bash.execute({ command: 'sleep 65 && echo "SLEEP_COMPLETED_SUCCESSFULLY"' });
    const elapsed = Math.round((Date.now() - startTime) / 1000);
    console.log(`Execution completed in ${elapsed}s. Result:`, sleepRes);
    if (!sleepRes.includes('SLEEP_COMPLETED_SUCCESSFULLY')) {
      throw new Error(`Command failed or timed out: ${sleepRes}`);
    }
    console.log('✅ run_bash executed for 65s without timing out!');

    // 3. Verify buffer capping on huge output
    console.log('Testing stdout buffer capping on live sandbox...');
    const hugeRes = await tools.run_bash.execute({ command: 'python3 -c "print(\'Z\' * 8000 + \'END_OF_OUTPUT\')"' });
    const stdoutMatch = hugeRes.match(/stdout: ([\s\S]*?), stderr:/);
    const stdoutLen = stdoutMatch ? stdoutMatch[1].length : 0;
    console.log(`Live command stdout length: ${stdoutLen} (max 4000)`);
    if (stdoutLen > 4000 || !hugeRes.includes('END_OF_OUTPUT')) {
      throw new Error(`Buffer capping failed on live sandbox: length=${stdoutLen}`);
    }
    console.log('✅ Live command stdout capped to 4,000 characters!');

    // 4. Create an image in sandbox, deliver via send_sandbox_image, and verify finish
    console.log('Generating test image in sandbox...');
    await tools.run_bash.execute({
      command: `python3 -c "
from PIL import Image, ImageDraw
img = Image.new('RGB', (200, 200), color=(73, 109, 137))
d = ImageDraw.Draw(img)
d.text((20, 90), 'Windface 3D Render', fill=(255, 255, 0))
img.save('/home/user/render_output.png')
" || (convert -size 200x200 xc:blue /home/user/render_output.png 2>/dev/null || echo 'image_fallback' > /home/user/render_output.png)`
    });

    const sendRes = await tools.send_sandbox_image.execute({
      filePath: '/home/user/render_output.png',
      caption: '🖼️ Rendered 3D Scene'
    });
    console.log('send_sandbox_image result:', sendRes);
    if (!sendRes.includes('Successfully delivered image')) {
      throw new Error(`Failed to deliver sandbox image: ${sendRes}`);
    }
    if (!imageBufferDelivered || imageBufferDelivered.length === 0) {
      throw new Error('Image delivery callback did not receive buffer');
    }
    console.log(`✅ send_sandbox_image delivered ${imageBufferDelivered.length} bytes!`);

    const finishRes = await tools.finish.execute({ summary: '3D model rendered and delivered' });
    console.log('finish result:', finishRes);
    console.log('✅ finish executed successfully!');

    console.log('\n========================================');
    console.log('ALL LIVE SANDBOX VERIFICATIONS PASSED!');
    console.log('========================================');

  } finally {
    console.log('Cleaning up live sandbox...');
    await desktop.kill().catch(() => {});
    console.log('Live sandbox killed.');
  }
}

testLiveSandbox().catch((err) => {
  console.error('❌ Live sandbox test failed:', err);
  process.exit(1);
});
