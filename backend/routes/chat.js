import express from 'express';
import { searchSimilarContent, generateResponse } from '../lib/vectordb.js';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { message, billId } = req.body;

    if (!message || !billId) {
      return res.status(400).json({
        error: 'Message and bill ID are required'
      });
    }

    // Search for relevant content in the bill
    console.log(`Searching for content related to: ${message}`);
    const similarContent = await searchSimilarContent(message, billId, 5);

    // Extract context from search results
    const context = similarContent
      .map(match => match.metadata.content)
      .join('\n\n');

    // Generate response using context
    console.log('Generating response...');
    const response = await generateResponse(message, context);

    // Get metadata for additional context
    const sources = similarContent.map(match => ({
      score: match.score,
      chunkIndex: match.metadata.chunkIndex,
      content: `${match.metadata.content.substring(0, 200)}...`,
    }));

    res.json({
      response,
      sources,
      billId,
    });

  } catch (error) {
    console.error('Error in chat:', error);
    res.status(500).json({
      error: `Failed to process chat: ${error.message}`
    });
  }
});

export default router;