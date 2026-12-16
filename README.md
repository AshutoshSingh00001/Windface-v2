# Windface

An autonomous AI agent capable of controlling a virtual Linux desktop environment using [E2B Desktop Sandbox](https://e2b.dev). The agent interacts visually with the desktop through automated screenshots, mouse/keyboard actions, terminal execution, and can be driven via a Telegram bot interface or CLI.

## Features

- **Virtual Desktop Automation**: Controls virtual desktop environments (mouse movements, clicks, typing, keyboard shortcuts, and bash commands).
- **Vision-Driven Reasoning**: Takes real-time screenshots of the desktop to analyze application state and guide multi-step execution.
- **Telegram Bot Interface**: Interactive control via Telegram with status streaming, session management, and task interruption (`/stop`, `/reset`).
- **Session & Memory Persistence**: Stores session history and sandbox mappings in Supabase.
- **Smart Routing**: Categorizes requests into conversational queries vs. desktop tasks.

## Project Structure

```
Windface/
├── .gitignore
├── README.md
└── e2b-agent/
    ├── src/
    │   ├── agent.ts              # Agent loop with vision-based step reasoning
    │   ├── index.ts              # CLI entry point
    │   ├── supabase.ts           # Supabase session and message management
    │   ├── telegram_bot.ts       # Telegram bot interface and request router
    │   └── tools/
    │       └── computer_use.ts   # E2B desktop control tools
    ├── kill_all_sandboxes.ts     # Cleanup utility for open sandboxes
    ├── package.json
    ├── tsconfig.json
    └── test_*.ts                 # Diagnostic tests
```

## Setup & Getting Started

### 1. Install Dependencies

```bash
cd e2b-agent
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the `e2b-agent` directory:

```env
E2B_API_KEY=your_e2b_api_key
ANTHROPIC_API_KEY=your_api_key
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_anon_key
```

Refer to `e2b-agent/.env.example` for reference.

### 3. Running the Agent

To run via CLI:

```bash
npm run start -- "Open the terminal and run a script"
```

To run the Telegram Bot:

```bash
npm run start:bot
```
