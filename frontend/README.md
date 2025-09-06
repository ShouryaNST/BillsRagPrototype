# Bills RAG Frontend

Next.js React application for the Bills RAG Prototype.

## Features

- **Bills List**: Browse and search parliamentary bills
- **Bill Processing**: Process PDFs for AI analysis
- **Interactive Chat**: Ask questions about bill contents
- **Responsive Design**: Modern UI with Tailwind CSS

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env.local` file:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

3. Start the development server:
```bash
npm run dev
```

The app will run on `http://localhost:3000`

## Configuration

### Environment Variables

- `NEXT_PUBLIC_API_URL`: Backend API URL (default: http://localhost:3001)

### API Integration

The frontend communicates with the backend through the API utility (`lib/api.js`). All API calls are configured to use the backend server.

## Pages

- `/`: Home page with bills list and search
- `/chat`: Interactive chat interface for bill analysis

## Components

- `BillsList`: Main bills listing with pagination and processing
- `ChatInterface`: Chat UI for Q&A about bills

## Scripts

- `npm run dev`: Start development server
- `npm run build`: Build for production
- `npm start`: Start production server
- `npm run lint`: Run code linting
- `npm run format`: Format code

## Development

Make sure the backend server is running on port 3001 before starting the frontend development server.