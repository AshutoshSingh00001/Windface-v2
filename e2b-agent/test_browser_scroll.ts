import 'dotenv/config';
import { BrowserManager } from './src/browser';
import { getBrowserTools } from './src/tools/browser_tools';
import http from 'http';

async function main() {
  console.log('Testing Browser Scrolling & Viewport...');

  // Start a local test HTTP server serving a long page with products
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Scroll Test Page</title>
        <style>
          body { margin: 0; padding: 20px; font-family: sans-serif; }
          .header { height: 300px; background: #eee; padding: 20px; }
          .spacer { height: 1200px; background: linear-gradient(white, #ddd); }
          #target-product {
            height: 250px;
            background: #4caf50;
            color: white;
            padding: 20px;
            border-radius: 8px;
            font-size: 24px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Search Suggestions Overlay</h1>
          <p>This overlay simulates Blinkit autocomplete dropdown.</p>
        </div>
        <div class="spacer"></div>
        <div id="target-product">
          <h2>Amul Taaza Milk 1L - ₹72</h2>
          <p>Product is located below the fold.</p>
        </div>
        <div style="height: 500px;"></div>
      </body>
      </html>
    `);
  });

  await new Promise<void>((resolve) => server.listen(9876, resolve));
  console.log('Test HTTP server listening on port 9876');

  // Launch local browser manager (headless, local test without proxy)
  const browser = new BrowserManager({ headless: true, proxy: { enabled: false } as any });
  const tools = getBrowserTools(browser);

  try {
    // 1. Navigate to test page
    console.log('\n--- Step 1: Navigate to test page ---');
    const navResult = await browser.navigate('http://localhost:9876');
    console.log(navResult);

    // Verify viewport
    const page = await browser.ensurePage();
    const vp = page.viewportSize();
    console.log('Viewport size:', vp);
    if (vp?.width === 1280 && vp?.height === 900) {
      console.log('✅ PASS: Viewport size is correctly 1280x900');
    } else {
      throw new Error(`Unexpected viewport size: ${JSON.stringify(vp)}`);
    }

    // Initial scroll position
    let scrollY = await page.evaluate(() => window.scrollY);
    console.log('Initial scrollY:', scrollY);

    // 2. Test browser_scroll down
    console.log('\n--- Step 2: Test browser_scroll down ---');
    const scrollDownRes = await tools.browser_scroll.execute({ direction: 'down', amount: 400 });
    console.log(scrollDownRes);
    scrollY = await page.evaluate(() => window.scrollY);
    console.log('After scroll down, scrollY:', scrollY);
    if (scrollY === 400) {
      console.log('✅ PASS: Scroll down scrolled exactly 400px');
    } else {
      throw new Error(`Expected scrollY 400, got ${scrollY}`);
    }

    // 3. Test scrolling target element into view
    console.log('\n--- Step 3: Test scrolling target element into view ---');
    const scrollElemRes = await tools.browser_scroll.execute({ selector: '#target-product' });
    console.log(scrollElemRes);
    scrollY = await page.evaluate(() => window.scrollY);
    console.log('After scrolling #target-product into view, scrollY:', scrollY);
    if (scrollY > 500) {
      console.log('✅ PASS: #target-product scrolled into view');
    } else {
      throw new Error(`Expected scrollY > 500, got ${scrollY}`);
    }

    // 4. Test screenshot with selector
    console.log('\n--- Step 4: Test screenshot with selector ---');
    const ssResult = await tools.browser_screenshot.execute({ selector: '#target-product' });
    console.log(ssResult);
    if (typeof ssResult === 'string' && ssResult.includes('Screenshot captured successfully')) {
      console.log('✅ PASS: Element screenshot captured successfully');
    } else {
      throw new Error(`Screenshot failed: ${ssResult}`);
    }

    // 5. Test scroll back to top
    console.log('\n--- Step 5: Test scroll to top ---');
    const scrollTopRes = await tools.browser_scroll.execute({ direction: 'top' });
    console.log(scrollTopRes);
    scrollY = await page.evaluate(() => window.scrollY);
    console.log('After scroll top, scrollY:', scrollY);
    if (scrollY === 0) {
      console.log('✅ PASS: Scrolled back to top');
    } else {
      throw new Error(`Expected scrollY 0, got ${scrollY}`);
    }

    console.log('\n🎉 ALL BROWSER SCROLL & VIEWPORT TESTS PASSED!');
  } finally {
    await browser.close().catch(() => {});
    server.close();
  }
}

main().catch((err) => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
