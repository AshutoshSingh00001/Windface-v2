import { Sandbox } from '@e2b/desktop';
import { BrowserManager } from './src/browser';
import * as dotenv from 'dotenv';
import assert from 'node:assert';

dotenv.config();

async function runSandboxTest() {
  console.log('=== Testing In-Sandbox Playwright Browser via CDP ===\n');

  console.log('1. Spawning E2B Sandbox...');
  const desktop = await Sandbox.create({ timeoutMs: 90 * 1000 });
  console.log('   ✅ Sandbox created:', desktop.sandboxId);

  let screenshotFired = false;
  const browserManager = new BrowserManager({
    desktop,
    onScreenshot: (buf) => {
      screenshotFired = true;
      assert(buf.length > 0, 'Screenshot buffer must have bytes');
    }
  });

  try {
    console.log('\n2. Testing in-sandbox browser navigation to public site...');
    const navResult = await browserManager.navigate('https://example.com');
    console.log('   Result:', navResult);
    assert(navResult.includes('Example Domain'), 'Must navigate and read title');
    console.log('   ✅ Public navigation succeeded');

    console.log('\n3. Testing in-sandbox browser navigation to local sandbox file...');
    await desktop.commands.run('echo "<h1>Sandbox 3D Render Output View</h1><p>Created by Blender</p>" > /home/user/render_view.html');
    const localNav = await browserManager.navigate('file:///home/user/render_view.html');
    console.log('   Result:', localNav);
    assert(localNav.includes('file:///home/user/render_view.html'), 'Must open file:// URL without error');
    console.log('   ✅ Local sandbox file navigation succeeded');

    console.log('\n4. Testing content extraction from sandbox file...');
    const content = await browserManager.getContent();
    console.log('   Extracted content:', content.replace(/\n/g, ' '));
    assert(content.includes('Sandbox 3D Render Output View'), 'Must read DOM from sandbox file');
    console.log('   ✅ Content extraction succeeded');

    console.log('\n5. Testing in-sandbox screenshot capture...');
    const buf = await browserManager.takeScreenshot();
    console.log('   Screenshot bytes:', buf.length);
    assert(buf.length > 1000, 'Screenshot must be a valid image');
    assert(screenshotFired, 'Screenshot callback must fire');
    console.log('   ✅ Screenshot captured successfully from inside E2B container');

    console.log('\n6. Testing clean close...');
    await browserManager.close();
    assert.strictEqual(browserManager.isOpen(), false, 'Browser should be closed');
    console.log('   ✅ In-sandbox browser closed cleanly');

    console.log('\n========================================');
    console.log('In-Sandbox CDP Browser Test PASSED! 🎉');
    console.log('========================================');
  } finally {
    await browserManager.close().catch(() => {});
    await desktop.kill().catch(() => {});
    console.log('Sandbox disposed.');
  }
}

runSandboxTest().catch((err) => {
  console.error('\n❌ Sandbox CDP Test Failed:', err);
  process.exit(1);
});
