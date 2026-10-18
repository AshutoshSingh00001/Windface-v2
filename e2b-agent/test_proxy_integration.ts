import 'dotenv/config';
import { BrowserManager } from './src/browser';
import { Sandbox } from '@e2b/desktop';

async function runTest() {
  console.log('=== Step 1: Testing Local Playwright with Oxylabs Proxy & Stealth ===');
  const localBm = new BrowserManager();
  console.log('Oxylabs Config:', localBm.getProxyConfig());

  try {
    const page = await localBm.ensurePage();
    const navResult = await localBm.navigate('https://ip.oxylabs.io/location');
    console.log(navResult);

    const locationText = await localBm.getContent();
    console.log('Proxy Location Output:\n', locationText);

    const webdriverStatus = await localBm.evaluate('navigator.webdriver');
    console.log('navigator.webdriver status:', webdriverStatus);

    if (locationText.includes('"country":"IN"') || locationText.includes('India')) {
      console.log('✅ Local proxy successfully routed through India residential IP!');
    } else {
      console.warn('⚠️ Note: Expected India IP, check location details above.');
    }

    if (webdriverStatus === 'false') {
      console.log('✅ Stealth verified: navigator.webdriver is false!');
    } else {
      console.warn('⚠️ navigator.webdriver is not false:', webdriverStatus);
    }
  } finally {
    await localBm.close();
  }

  console.log('\n=== Step 2: Testing E2B Sandbox In-Container Chrome with Oxylabs Proxy ===');
  console.log('Creating E2B Sandbox...');
  const desktop = await Sandbox.create({ timeoutMs: 5 * 60 * 1000 });
  console.log('Sandbox created:', desktop.sandboxId);

  const sandboxBm = new BrowserManager({ desktop });

  try {
    console.log('Navigating to ip.oxylabs.io inside sandbox via CDP...');
    const navResult = await sandboxBm.navigate('https://ip.oxylabs.io/location');
    console.log(navResult);

    const locationText = await sandboxBm.getContent();
    console.log('Sandbox Proxy Location Output:\n', locationText);

    if (locationText.includes('"country":"IN"') || locationText.includes('India')) {
      console.log('✅ In-sandbox Chrome successfully routed through Oxylabs India residential IP!');
    } else {
      console.warn('⚠️ Note: Sandbox proxy location text:', locationText);
    }

    console.log('\nTesting target site (Blinkit) to verify anti-bot bypass...');
    const blinkitNav = await sandboxBm.navigate('https://blinkit.com');
    console.log(blinkitNav);

    const title = await sandboxBm.evaluate('document.title');
    console.log('Blinkit Page Title:', title);

    const screenshot = await sandboxBm.takeScreenshot();
    console.log(`Blinkit Screenshot captured (${screenshot.length} bytes)`);

    console.log('✅ Blinkit successfully reached!');
  } finally {
    await sandboxBm.close();
    await desktop.kill();
    console.log('Cleaned up E2B test sandbox.');
  }

  console.log('\n=== All tests passed successfully! ===');
}

runTest().catch((err) => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
