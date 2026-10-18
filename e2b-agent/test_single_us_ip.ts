import 'dotenv/config';
import { BrowserManager } from './src/browser';
import { getOxylabsConfig, buildOxylabsUsername } from './src/proxy';
import assert from 'node:assert';

async function main() {
  console.log('=== Verifying Single US IP Anti-Detection Configuration ===\n');

  // Test 1: Proxy Configuration defaults to US
  console.log('1. Checking Oxylabs Proxy configuration...');
  const proxy = getOxylabsConfig();
  console.log(`   Proxy Enabled: ${proxy.enabled}`);
  console.log(`   Proxy Country: ${proxy.country}`);
  assert.strictEqual(proxy.country, 'us', 'Proxy country must be "us"');
  const formattedUser = buildOxylabsUsername(proxy);
  console.log(`   Formatted Username: ${formattedUser}`);
  assert(formattedUser.includes('-cc-us'), 'Username must contain -cc-us');
  console.log('   ✅ PASS: Proxy config correctly targets US residential egress.\n');

  // Test 2: BrowserManager Cloudflare Challenge Handler presence
  console.log('2. Checking BrowserManager Cloudflare Challenge Handler...');
  const bm = new BrowserManager();
  assert.strictEqual(typeof bm.handleCloudflareChallenge, 'function', 'handleCloudflareChallenge must be defined');
  console.log('   ✅ PASS: handleCloudflareChallenge is implemented on BrowserManager.\n');

  // Test 3: Verify BrowserManager safe state
  console.log('3. Checking BrowserManager state...');
  assert.strictEqual(bm.isOpen(), false, 'Browser should be closed initially');
  const stateSummary = await bm.getStateSummary();
  assert(stateSummary.includes('No browser page is currently active'), 'Safe state summary check');
  console.log('   ✅ PASS: BrowserManager initial state is safe.\n');

  console.log('====================================================');
  console.log('🎉 ALL SINGLE US IP CONFIGURATION CHECKS PASSED!');
  console.log('====================================================');
}

main().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
