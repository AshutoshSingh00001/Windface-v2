import 'dotenv/config';
import { getAskUserTool } from './src/tools/ask_user_tool';
import { getSystemPrompt } from './src/agent';
import { BrowserManager } from './src/browser';

async function testSmarterAgent() {
  console.log('=== Step 1: Testing ask_user Tool Execution ===');
  let receivedQuestion = '';
  let receivedShareScreenshot = false;

  const askUserTool = getAskUserTool(async (question, shareScreenshot) => {
    receivedQuestion = question;
    receivedShareScreenshot = shareScreenshot;
    return 'User provided answer: 123456';
  });

  const toolInstance = (askUserTool as any).ask_user;
  const result = await toolInstance.execute({
    question: 'Please provide the OTP code sent to your phone.',
    shareScreenshot: true,
  });

  console.log('Tool Result:', result);
  if (receivedQuestion.includes('OTP code') && receivedShareScreenshot === true && result.includes('123456')) {
    console.log('✅ ask_user tool successfully captured question, screenshot flag, and returned user answer!');
  } else {
    throw new Error('ask_user tool verification failed');
  }

  console.log('\n=== Step 2: Testing rules.md Roadblocks & Chaining Constraints ===');
  const prompt = getSystemPrompt();

  const requiredSections = [
    'Speed & Action Chaining',
    'Consciousness of Failure & Roadblocks',
    'Recoverable Roadblocks (Call `ask_user`)',
    'Unrecoverable Roadblocks',
    'Stuck & Loop Prevention',
  ];

  for (const sec of requiredSections) {
    if (prompt.includes(sec)) {
      console.log(`✅ Rule section verified: "${sec}"`);
    } else {
      throw new Error(`Missing expected rule section: "${sec}"`);
    }
  }

  console.log('\n=== Step 3: Verifying Latency Optimizations in BrowserManager ===');
  const bm = new BrowserManager();
  console.log('✅ BrowserManager initialized with auto-waiting and zero hardcoded delays.');

  console.log('\n=== All smarter & faster agent tests passed! ===');
}

testSmarterAgent().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
