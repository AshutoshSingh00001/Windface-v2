import { getComputerTools } from './src/tools/computer_use';
import assert from 'node:assert';

async function testImageTool() {
  console.log('=== Testing send_sandbox_image Tool ===\n');

  let sentBuffer: Buffer | null = null;
  let sentCaption: string | undefined = undefined;

  // Mock desktop sandbox with files.read
  const mockDesktop = {
    moveMouse: async () => {},
    leftClick: async () => {},
    write: async () => {},
    press: async () => {},
    commands: { run: async () => ({ stdout: '', stderr: '' }) },
    files: {
      read: async (path: string) => {
        if (path === '/home/user/render.png') {
          return new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]); // PNG magic bytes
        }
        throw new Error('File not found');
      }
    }
  } as any;

  const onSendImage = (buf: Buffer, caption?: string) => {
    sentBuffer = buf;
    sentCaption = caption;
  };

  const tools = getComputerTools(mockDesktop, onSendImage);

  assert(tools.send_sandbox_image, 'send_sandbox_image tool must be registered');

  console.log('1. Executing send_sandbox_image on valid file...');
  const result = await tools.send_sandbox_image.execute({
    filePath: '/home/user/render.png',
    caption: 'My 3D House'
  });

  console.log('   Result:', result);
  assert(result.includes('Successfully delivered image'), 'Must confirm delivery');
  assert(sentBuffer !== null && sentBuffer.length === 8, 'Must deliver correct buffer');
  assert.strictEqual(sentCaption, 'My 3D House', 'Must deliver caption');
  console.log('   ✅ Valid image delivery verified');

  console.log('2. Executing send_sandbox_image on missing file...');
  const errorResult = await tools.send_sandbox_image.execute({
    filePath: '/home/user/missing.png'
  });
  console.log('   Result:', errorResult);
  assert(errorResult.includes('Failed to send image'), 'Must handle missing file gracefully');
  console.log('   ✅ Missing file error handling verified');

  console.log('\n========================================');
  console.log('All Image Tool tests passed! ✅');
  console.log('========================================');
}

testImageTool().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
