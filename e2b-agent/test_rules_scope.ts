import 'dotenv/config';
import { getSystemPrompt } from './src/agent';

async function testRules() {
  console.log('=== Testing rules.md Dynamic Loading ===');
  const prompt = getSystemPrompt();

  console.log('System prompt length:', prompt.length);

  if (prompt.includes('Strict Scope & Minimal Action Principle')) {
    console.log('✅ rules.md successfully loaded into system prompt!');
  } else {
    throw new Error('rules.md content missing from getSystemPrompt()');
  }

  if (prompt.includes('DO NOT perform speculative follow-up actions')) {
    console.log('✅ Anti-overaction rules verified in prompt!');
  } else {
    throw new Error('Anti-overaction rules missing');
  }

  console.log('=== Rules verification passed! ===');
}

testRules().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
