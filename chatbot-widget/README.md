# DevOrbit AI Assistant — FAQ Chatbot Widget

A lightweight, offline Q&A chatbot widget for DevOrbit. Answers only from your custom knowledge base. No API keys needed.

## Files

| File | Purpose |
|---|---|
| `widget.js` | The embeddable widget script |
| `database.json` | DevOrbit Q&A database (edit this) |
| `index.html` | Demo page showing the widget in action |
| `../robo.gif` | Robot animated icon (place at your desired path) |

---

## Quick Start

```bash
cd chatbot-widget
python3 -m http.server 3002
# Open http://localhost:3002
```

---

## How to Embed on Any Page

### 1. Copy files to your project
Place `widget.js`, `database.json`, and `robo.gif` in your website's directory.

### 2. Add the script tag
```html
<script
  src="widget.js"
  data-db="database.json"
  data-site="DevOrbit"
  data-gif="robo.gif"
  data-color="#2563eb"
></script>
```

### 3. Done!
The robot appears at the bottom-right. It greets visitors after 3–5 seconds and only answers questions from your database.

---

## Customization

### Via data attributes

```html
<script
  src="widget.js"
  data-db="/path/to/database.json"
  data-site="Your Site Name"
  data-gif="/path/to/robot.gif"
  data-color="#2563eb"
></script>
```

| Attribute | Default | Description |
|---|---|---|
| `data-db` | `database.json` | Path to your Q&A JSON file |
| `data-site` | `DevOrbit` | Site name (used in bot messages) |
| `data-gif` | `robo.gif` | Path to your robot animation GIF |
| `data-color` | `#2563eb` | Primary brand color |

### Via JavaScript config (advanced)

```html
<script>
  window.DevOrbitBotConfig = {
    databaseUrl: '/data/faq.json',
    siteName: 'DevOrbit',
    robotGifUrl: '/assets/robo.gif',
    primaryColor: '#2563eb',
    threshold: 0.35,
    feedbackEnabled: true,
  };
</script>
<script src="widget.js"></script>
```

---

## Database Format

Edit `database.json` with your own Q&A pairs:

```json
[
  {
    "question": "What services does DevOrbit offer?",
    "answer": "DevOrbit offers web development, mobile apps, AI solutions, cloud infrastructure, UI/UX design, and DevOps consulting."
  },
  {
    "question": "How can I contact DevOrbit?",
    "answer": "Email us at hello@devorbit.com or call +1 (555) 123-4567."
  }
]
```

- Add as many pairs as needed
- Keep questions concise and keyword-rich for best matching
- The sample database includes 15 DevOrbit-specific Q&A pairs

---

## How Matching Works

1. User input and database questions are converted to lowercase, punctuation removed
2. Words are tokenized into frequency vectors
3. **Cosine similarity** measures the angle between vectors
4. A keyword overlap bonus improves short-query matching
5. If best score is above threshold (default 0.35), that answer is returned
6. Otherwise, a polite fallback message is shown

## Behaviors

- **Greeting popup** appears 3–5s after page load (once per session via `sessionStorage`)
- **Quick action buttons** let users click common questions
- **Lead generation**: if a user asks about starting a project, the bot offers a free consultation
- **Session history**: chat is preserved during the current browser session
- **Conversation restores** if chat is minimized and reopened
- **Feedback**: "Helpful?" thumbs appear after each answer; logged to `localStorage`

## Embedding on Any Page (Single <script> tag)

```html
<!DOCTYPE html>
<html>
<head>...</head>
<body>
  <!-- Your page content -->

  <!-- Widget at end of body -->
  <script src="/assets/widget.js" data-db="/data/faq.json" data-site="My Site"></script>
</body>
</html>
```
