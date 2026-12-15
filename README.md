# Windface — Android (Kotlin + Jetpack Compose)

Windface is a native Android AI life-ops agent rewritten from the Windface web agent workspace into **Kotlin** and **Jetpack Compose** (Material Design 3), preserving the Windface brand palette, autonomous multi-step tool calling, UPI QR/deep-link checkout, Personal Vault guardrails, Control Center auto-login management, Composio 100-app integrations, Persistent Agent Memory, and recurring/one-time Nudges.

## Features

- **Home**: Hero artwork banner, quick prompt composer, instant action suggestion chips, supported Indian platforms showcase, and quick tiles for Control Center, Agent Memory, Personal Vault, and Composio Apps.
- **Chat & Autonomous Agent**: Multi-thread task switcher, collapsible agent step pills, interactive floating Ask-User confirmation modal, live UPI QR code generation (ZXing) + 1-tap GPay / PhonePe / Paytm / Any UPI deep links, Stealth Mode toggle, Photo Picker / Camera / Document attachments, and Voice input (`SpeechRecognizer`) + spoken replies (`TextToSpeech`).
- **Control Center**: Manage auto-login site credentials with fixed-password vs OTP-only auth modes, Quick Domain Revoke bar, and strict 4–8 digit OTP exclusion guardrail.
- **Vault**: Store Government IDs, delivery addresses, and official records with per-card `Allowed` / `Ask First` / `Blocked` agent permissions and automatic single-phone memory routing.
- **Composio Apps (100+ Integrations)**: Searchable 100-app catalog across 8 categories with live Composio OAuth initiation (`CustomTabsIntent`), Action Schema Inspector, and live action execution.
- **Memory & Data**: Persistent Agent Memory editor injected into every AI task plus data reset controls.
- **Nudges**: Daily, weekly, weekday, and fixed-date one-time nudges (with natural schedule parsing), `/morning` and `/weekly-irctc` quick presets, and 3x daily proactive check-ins.

## Configuration (AI Studio Secrets Panel)

Configure your keys securely in the **Secrets panel in AI Studio** (accessed via `BuildConfig`):

- `ANTHROPIC_API_KEY`: Enables the multi-step autonomous Windface AI agent.
- `COMPOSIO_API_KEY`: Enables live Composio OAuth flows and REST action execution.
- `E2B_API_KEY`: Enables cloud Linux sandbox execution.
- `SUPABASE_URL` & `SUPABASE_KEY`: Enables optional cloud sync to `windface_conversations` and `windface_website_logins`.
