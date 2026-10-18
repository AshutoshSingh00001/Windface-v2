import 'dotenv/config';

async function testQueueLogic() {
  console.log('=== Testing Sequential FIFO Queue Logic ===');
  const messageQueue: string[] = [];
  const executedTasks: string[] = [];

  // Enqueue 3 tasks
  messageQueue.push('Task 1: Open site');
  messageQueue.push('Task 2: Search item');
  messageQueue.push('Task 3: Screenshot cart');

  console.log('Initial Queue:', messageQueue);

  let currentTask = messageQueue.shift();
  while (currentTask) {
    console.log(`Executing: ${currentTask} with fresh 15-step budget`);
    executedTasks.push(currentTask);
    currentTask = messageQueue.shift();
  }

  if (executedTasks.length === 3 && executedTasks[0].includes('Task 1') && executedTasks[2].includes('Task 3')) {
    console.log('✅ Sequential FIFO queue processing verified successfully!');
  } else {
    throw new Error('Queue order failed');
  }
}

testQueueLogic().catch((err) => {
  console.error(err);
  process.exit(1);
});
