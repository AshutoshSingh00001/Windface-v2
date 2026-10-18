import { BrowserManager } from './src/browser';
import { getBrowserTools } from './src/tools/browser_tools';
import assert from 'node:assert';

async function runTests() {
  console.log('=== Testing Playwright Browser Integration ===\n');

  let screenshotCallbackFired = false;
  const browserManager = new BrowserManager({
    headless: true,
    onScreenshot: (buf) => {
      screenshotCallbackFired = true;
      assert(buf.length > 0, 'Screenshot buffer must not be empty');
    }
  });

  try {
    console.log('1. Testing browser_navigate...');
    const navResult = await browserManager.navigate('https://example.com');
    console.log('   Result:', navResult);
    assert(navResult.includes('Example Domain'), 'Page title should contain "Example Domain"');
    console.log('   ✅ Navigation succeeded');

    console.log('2. Testing browser_get_content...');
    const content = await browserManager.getContent();
    console.log('   Preview:', content.slice(0, 100).replace(/\n/g, ' '));
    assert(content.toLowerCase().includes('example'), 'Content must include example text');
    console.log('   ✅ Content extraction succeeded');

    console.log('3. Testing browser_eval...');
    const evalResult = await browserManager.evaluate('document.title');
    console.log('   Evaluated title:', evalResult);
    assert.strictEqual(evalResult, 'Example Domain');
    console.log('   ✅ JavaScript evaluation succeeded');

    console.log('4. Testing browser_screenshot...');
    const screenshotBuffer = await browserManager.takeScreenshot();
    console.log('   Screenshot bytes:', screenshotBuffer.length);
    assert(screenshotBuffer.length > 1000, 'Screenshot should be a valid image');
    assert(screenshotCallbackFired, 'onScreenshot callback should have fired');
    console.log('   ✅ Screenshot & Telegram callback succeeded');

    console.log('5. Testing tool schema & execution...');
    const tools = getBrowserTools(browserManager);
    assert(tools.browser_navigate, 'browser_navigate tool exists');
    assert(tools.browser_click, 'browser_click tool exists');
    assert(tools.browser_type, 'browser_type tool exists');
    assert(tools.browser_get_content, 'browser_get_content tool exists');
    assert(tools.browser_screenshot, 'browser_screenshot tool exists');
    assert(tools.browser_eval, 'browser_eval tool exists');

    // Test tool execution directly
    // @ts-ignore
    const toolContent = await tools.browser_get_content.execute({ maxLength: 100 });
    assert(toolContent.length > 0, 'Tool execution returns text');
    console.log('   ✅ AI SDK tool definitions verified');

    console.log('6. Testing browser_close...');
    await browserManager.close();
    assert.strictEqual(browserManager.isOpen(), false, 'Browser should be closed');
    console.log('   ✅ Browser close succeeded');

    console.log('\n========================================');
    console.log('All Playwright tests passed successfully! ✅');
    console.log('========================================');
  } catch (err) {
    console.error('\n❌ Test failed:', err);
    await browserManager.close().catch(() => {});
    process.exit(1);
  }
}

runTests();
