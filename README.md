# NexaFlow AI – AI Business Automation Platform

NexaFlow AI is an AI-powered business automation platform designed to simplify lead management, automate customer communication, and manage task follow-ups through intelligent workflows.

## Features

- **Lead Management:** Capture, organize, update, assign, and track business leads.
- **AI Lead Classification:** Automatically classify leads by category, priority, and customer intent.
- **AI Customer Replies:** Generate personalized customer responses.
- **Task Management:** Create, assign, prioritize, and track follow-up tasks.
- **Automated Reminders:** Send upcoming and overdue task reminders through email and dashboard notifications.
- **Notification Center:** Track and manage system and task notifications.
- **Analytics Dashboard:** Monitor leads, priorities, categories, and business activity.
- **n8n Integration:** Automate workflows and monitor execution history.

## Tech Stack

**Frontend**
- React
- Vite
- Tailwind CSS
- Axios
- React Router
- Lucide React

**Backend**
- Node.js
- Express.js
- MongoDB
- Mongoose

**AI & Automation**
- Google Gemini
- n8n
- Docker

## Project Structure

```text
nexaflow-ai/
├── client/             # React frontend
├── server/             # Express backend
├── infrastructure/     # Docker configuration
├── .gitignore
└── README.md
```

## Local Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd nexaflow-ai
```

### 2. Install frontend dependencies

```bash
cd client
npm install
```

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

### 3. Install backend dependencies

```bash
cd ../server
npm install
```

Create `server/.env` with your MongoDB connection string and required API configuration.

Start the backend:

```bash
npm run dev
```

## Automation Setup

Use the Docker configuration in `infrastructure/` to run the local MongoDB and n8n services.

Configure the required n8n credentials, encryption key, Gemini integration, and Gmail OAuth credentials separately.

## Environment Variables

Keep all credentials and private configuration in environment files. Never commit API keys, database credentials, OAuth tokens, or encryption keys to GitHub.

## Project Status

Developed as a full-stack AI business automation demo project.
