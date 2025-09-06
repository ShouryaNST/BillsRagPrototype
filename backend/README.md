# Bills RAG Backend

Express.js API server for the Bills RAG Prototype application.

## Features

- **Bills API**: Scrapes parliamentary bills from PRS India
- **Chat API**: RAG-powered Q&A about bill contents
- **Process Bill API**: PDF processing and vectorization
- **Bill Summary API**: Retrieves processed bill summaries

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file with required environment variables:
```env
PINECONE_API_KEY=your_pinecone_api_key
GEMINI_API_KEY=your_gemini_api_key
PINECONE_INDEX_NAME=rashtram-bills
```

3. Start the development server:
```bash
npm run dev
```

The server will run on `http://localhost:3001`

## API Endpoints

### GET /api/bills
Fetch parliamentary bills with pagination
- Query params: `page`, `limit`
- Returns bills data with pagination info

### POST /api/chat
Chat with AI about bill contents
- Body: `{ message, billId, billTitle }`
- Returns AI response with sources

### POST /api/process-bill
Process a bill PDF for analysis
- Body: `{ billId, pdfUrl, title }`
- Returns processing status and summary

### GET /api/bill-summary
Get summary for a processed bill
- Query params: `billId`
- Returns bill summary if available

### GET /health
Health check endpoint

## Environment Variables

- `PINECONE_API_KEY`: API key for Pinecone vector database
- `GEMINI_API_KEY`: API key for Google Gemini AI
- `PINECONE_INDEX_NAME`: Name of the Pinecone index
- `PORT`: Server port (default: 3001)

## Scripts

- `npm run dev`: Start development server with auto-reload
- `npm start`: Start production server
- `npm run lint`: Run code linting
- `npm run format`: Format code