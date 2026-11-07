import { generateText } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';

const anthropic = createAnthropic({
  baseURL: 'https://antigravity-claude-proxy-3.onrender.com/v1',
  apiKey: 'dummy-key',
});

const model = anthropic('gemini-3.8-flash-tiered');

// 1x1 pixel red image in base64
const dummyBase64Image = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function testVision() {
  console.log('Sending vision request to proxy...');
  try {
    const response = await generateText({
      model,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'What color is this 1x1 pixel image?' },
            { type: 'image', image: `data:image/png;base64,${dummyBase64Image}` }
          ]
        }
      ]
    });
    console.log('Response:', response.text);
  } catch (error) {
    console.error('Error:', error);
  }
}

testVision();
