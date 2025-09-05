import { NextRequest, NextResponse } from 'next/server';
import { storeBillContentInChunks, generateBillSummary, checkBillExists, getIndex } from '../../../lib/vectordb';
import { pdfProcessor } from '../../../lib/pdfProcessor';

export async function POST(request) {
  try {
    console.log('Process bill API called');
    
    const { billId, pdfUrl, title } = await request.json();
    console.log('Request data:', { billId, pdfUrl: pdfUrl?.substring(0, 50) + '...', title });

    if (!billId || !pdfUrl) {
      console.log('Missing required fields');
      return NextResponse.json(
        { error: 'Bill ID and PDF URL are required' },
        { status: 400 }
      );
    }

    // Check if bill already exists in database
    const existenceCheck = await checkBillExists(billId);
    if (existenceCheck.exists) {
      console.log(`Bill ${billId} already exists in database with ${existenceCheck.chunksCount} chunks`);
      
      try {
        // Generate a real summary from the existing content
        console.log('Generating summary from existing bill content...');
        
        // Get some content chunks from the existing bill
        const index = getIndex();
        const contentQuery = await index.query({
          vector: new Array(768).fill(0),
          topK: 5, // Get first 5 chunks for summary
          filter: { billId: { "$eq": billId.toString() } },
          includeMetadata: true,
        });
        
        if (contentQuery.matches && contentQuery.matches.length > 0) {
          // Extract content from the chunks
          const contextText = contentQuery.matches
            .map(match => match.metadata.content || match.metadata.text || '')
            .filter(content => content.length > 0)
            .join('\n\n');
          
          if (contextText) {
            // Generate AI summary using the stored content
            const aiSummary = await generateBillSummary(contextText, title || existenceCheck.billTitle);
            
            return NextResponse.json({
              success: true,
              message: `Bill ${billId} already exists in database`,
              chunksStored: existenceCheck.chunksCount || 0,
              summary: aiSummary,
              vectorStorage: true,
              processingMethod: 'existing-data-with-summary',
              alreadyProcessed: true,
              billTitle: existenceCheck.billTitle,
              lastProcessed: existenceCheck.lastProcessed
            });
          }
        }
      } catch (summaryError) {
        console.error('Error generating summary from existing content:', summaryError);
      }
      
      // Fallback to processing status if summary generation fails
      const existingSummary = `**${title || existenceCheck.billTitle || 'Parliamentary Bill'}**

✅ **Already Processed** - This bill has been previously analyzed and is available in our database.

**Processing Details:**
• Last processed: ${existenceCheck.lastProcessed ? new Date(existenceCheck.lastProcessed).toLocaleDateString() : 'Previously processed'}
• Data chunks available: ${existenceCheck.chunksCount || 'Multiple'} chunks of content
• Status: ✅ Ready for detailed analysis and Q&A

**Available for Analysis:**
• ✅ Full text content extracted and processed
• ✅ Key provisions and sections identified  
• ✅ Legislative context and implications analyzed
• ✅ Ready to answer specific questions about the bill

**What you can ask me:**
• **"What are the main provisions of this bill?"**
• **"What is the purpose and scope of this legislation?"**
• **"What are the potential impacts of this bill?"**
• **"Which sections deal with [specific topic]?"**
• **"Summarize the key changes proposed"**
• **"What are the implementation timelines?"**

🚀 **I'm ready to provide detailed analysis** based on the stored bill content. What would you like to know about this legislation?`;

      return NextResponse.json({
        success: true,
        message: `Bill ${billId} already exists in database`,
        chunksStored: existenceCheck.chunksCount || 0,
        summary: existingSummary,
        vectorStorage: true,
        processingMethod: 'existing-data',
        alreadyProcessed: true,
        billTitle: existenceCheck.billTitle,
        lastProcessed: existenceCheck.lastProcessed
      });
    }

    console.log('Processing actual PDF content with chunking...');
    
    // Process PDF and create chunks
    const processedData = await pdfProcessor.processPDFAndCreateChunks(pdfUrl, billId, title);
    console.log(`Successfully processed PDF into ${processedData.totalChunks} chunks`);

    // Store all chunks in Pinecone vector database
    console.log('Storing chunked bill content in vector database...');
    const result = await storeBillContentInChunks(processedData.chunks);
    
    // Generate AI summary using the first few chunks for context
    console.log('Generating AI summary from actual content...');
    const contextText = processedData.chunks.slice(0, 3).map(chunk => chunk.content).join('\n\n');
    const aiSummary = await generateBillSummary(contextText, title);

    console.log(`Successfully processed bill ${billId} with ${result.chunksStored} chunks stored`);

    return NextResponse.json({
      success: true,
      message: `Successfully processed bill ${billId} with full content chunking`,
      chunksStored: result.chunksStored,
      totalChunks: processedData.totalChunks,
      originalLength: processedData.originalLength,
      summary: aiSummary,
      vectorStorage: true,
      processingMethod: 'full-pdf-chunking',
      pdfMetadata: processedData.pdfMetadata
    });

  } catch (error) {
    console.error('Error processing bill:', error);
    return NextResponse.json(
      { error: `Failed to process bill: ${error.message}` },
      { status: 500 }
    );
  }
}
