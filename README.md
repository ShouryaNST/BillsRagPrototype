# Bills RAG Prototype

AI-powered analysis system for parliamentary bills and legislation, now split into separate frontend and backend services.

## Architecture

This project has been restructured into a modern microservices architecture:

- **Frontend** (`/frontend`): Next.js React application 
- **Backend** (`/backend`): Express.js API server

## Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### 1. Setup Backend (Required First)

```bash
cd backend
npm install

# Create .env file with your API keys
cp .env.example .env
# Edit .env with your actual API keys

npm run dev
```

Backend runs on: `http://localhost:3001`

### 2. Setup Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: `http://localhost:3000`

## Environment Variables

### Backend (.env)
```env
PINECONE_API_KEY=your_pinecone_api_key
GEMINI_API_KEY=your_gemini_api_key
PINECONE_INDEX_NAME=rashtram-bills
PORT=3001
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Features

- **Parliamentary Bills Database**: Scrapes and displays bills from PRS India
- **PDF Processing**: Extracts and chunks bill content for analysis
- **Vector Search**: Finds relevant content using semantic search
- **AI Chat Interface**: Ask questions about specific bills
- **Responsive Design**: Modern UI built with Tailwind CSS

## API Endpoints

The backend provides RESTful APIs:

- `GET /api/bills` - List parliamentary bills with pagination
- `POST /api/process-bill` - Process bill PDFs for analysis
- `POST /api/chat` - Chat with AI about bill contents
- `GET /api/bill-summary` - Get bill summaries
- `GET /health` - Health check

## Development

### Running Both Services

You can run both services simultaneously:

```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend  
cd frontend && npm run dev
```

### Project Structure

```
/
├── frontend/          # Next.js React app
│   ├── app/          # Next.js app router pages
│   ├── lib/          # Frontend utilities
│   └── public/       # Static assets
├── backend/          # Express.js API server
│   ├── routes/       # API route handlers
│   ├── lib/          # Backend utilities
│   └── server.js     # Main server file
└── README.md         # This file
```

## Migration Notes

This project was migrated from a monolithic Next.js app to separate frontend/backend services:

- All API routes moved from `/app/api` to backend Express routes
- Frontend updated to use REST API calls instead of internal Next.js APIs
- Same functionality maintained, better separation of concerns
- Independent deployment and scaling capabilities

## Deployment

Each service can be deployed independently:

- **Frontend**: Deploy to Vercel, Netlify, or any static hosting
- **Backend**: Deploy to Railway, Render, or any Node.js hosting

Make sure to update `NEXT_PUBLIC_API_URL` to point to your deployed backend.

## Contributing

1. Make changes in respective `/frontend` or `/backend` directories
2. Test both services work together
3. Update documentation as needed
