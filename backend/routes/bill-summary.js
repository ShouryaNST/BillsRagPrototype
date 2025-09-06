import express from 'express';
import { getIndex } from '../lib/vectordb.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const billId = req.query.billId;

    if (!billId) {
      return res.status(400).json({
        error: 'Bill ID is required'
      });
    }

    const index = getIndex();
    
    // Search for any chunk of this bill to get the summary from metadata
    const searchResults = await index.query({
      vector: new Array(768).fill(0), // dummy vector
      topK: 1,
      filter: { billId: { "$eq": billId } },
      includeMetadata: true,
    });

    if (searchResults.matches && searchResults.matches.length > 0) {
      const summary = searchResults.matches[0].metadata.summary;
      const title = searchResults.matches[0].metadata.title;
      
      res.json({
        billId,
        title,
        summary,
        hasData: true,
      });
    } else {
      res.json({
        billId,
        summary: null,
        hasData: false,
        message: 'Bill not yet processed or no data available',
      });
    }

  } catch (error) {
    console.error('Error fetching bill summary:', error);
    res.status(500).json({
      error: `Failed to fetch summary: ${error.message}`
    });
  }
});

export default router;