import { BrowserManager, buildUpiDeepLinkUrls } from './src/browser';
import assert from 'node:assert';

async function testQrExtractionLogic() {
  console.log('=== Testing UPI QR Code Extraction & Deep Link Delivery ===\n');

  const mockDesktop = {
    commands: {
      run: async (cmd: string) => {
        if (cmd.includes('python3')) {
          return {
            stdout: 'DECODED:upi://pay?pa=blinkit@icici&pn=Blinkit%20Commerce&am=149.00&cu=INR&tr=REF123456789',
            stderr: '',
          };
        }
        return { stdout: '', stderr: '' };
      },
    },
    files: {
      write: async () => {},
    },
  } as any;

  let deliveredBuffer: Buffer | null = null;
  let deliveredUpiUri: string | undefined = undefined;
  let deliveredCaption: string | undefined = undefined;

  const mockBrowser = new BrowserManager({
    desktop: mockDesktop,
    onScreenshot: async (buf, meta) => {
      deliveredBuffer = buf;
      deliveredUpiUri = meta?.upiUri;
      deliveredCaption = meta?.caption;
    },
  });

  // Override takeScreenshot on mock
  mockBrowser.takeScreenshot = async () => Buffer.from([1, 2, 3, 4]);
  mockBrowser.isOpen = () => true;
  (mockBrowser as any).page = {
    isClosed: () => false,
    frames: () => [
      {
        evaluate: async () => null,
      },
    ],
  };

  console.log('1. Executing extractQrCode with visible QR code...');
  const result = await mockBrowser.extractQrCode();

  console.log('Extraction Result:\n', result);

  assert(result.includes('Successfully extracted UPI payment link'), 'Must indicate success');
  assert(result.includes('• Payee: Blinkit Commerce'), 'Must parse payee name');
  assert(result.includes('• VPA / UPI ID: blinkit@icici'), 'Must parse VPA');
  assert(result.includes('• Amount: ₹149.00'), 'Must parse amount');
  assert(result.includes('/pay?u='), 'Must include tappable mobile redirect link');
  assert(result.includes('&app=gpay'), 'Must include Google Pay deep link');
  assert(result.includes('&app=phonepe'), 'Must include PhonePe deep link');
  assert(result.includes('&app=paytm'), 'Must include Paytm deep link');
  assert(deliveredBuffer !== null, 'Must automatically deliver QR code screenshot buffer');
  assert.strictEqual(
    deliveredUpiUri,
    'upi://pay?pa=blinkit@icici&pn=Blinkit%20Commerce&am=149.00&cu=INR&tr=REF123456789',
    'Must pass decoded UPI URI to screenshot handler for Telegram inline buttons'
  );
  assert(deliveredCaption && deliveredCaption.includes('Tap to Pay on Mobile'), 'Must pass formatted caption');

  const urls = buildUpiDeepLinkUrls(deliveredUpiUri!);
  assert(urls.payUrl.includes('/pay?u='), 'payUrl must point to /pay endpoint');

  console.log('\n========================================');
  console.log('UPI QR Extraction & Deep Link tests passed! ✅');
  console.log('========================================');
}

testQrExtractionLogic().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
