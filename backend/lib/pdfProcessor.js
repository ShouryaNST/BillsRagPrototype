export class PDFProcessor {
  constructor() {
    this.chunkSize = 1000; // Characters per chunk
    this.overlap = 200; // Overlap between chunks
  }

  /**
   * Download PDF from URL and extract text
   */
  async extractTextFromPDF(pdfUrl) {
    try {
      console.log(`Downloading PDF from: ${pdfUrl}`);
      
      // Use dynamic import for node-fetch and require for pdf-parse
      const { default: fetch } = await import('node-fetch');
      const pdf = require('pdf-parse');
      
      // Download the PDF
      const response = await fetch(pdfUrl);
      if (!response.ok) {
        throw new Error(`Failed to download PDF: ${response.status} ${response.statusText}`);
      }

      const buffer = await response.buffer();
      console.log(`Downloaded PDF buffer size: ${buffer.length} bytes`);

      // Parse PDF and extract text - pass buffer directly to pdf-parse
      const pdfData = await pdf(buffer);
      console.log(`Extracted text length: ${pdfData.text.length} characters`);
      console.log(`Number of pages: ${pdfData.numpages}`);

      return {
        text: pdfData.text,
        numPages: pdfData.numpages,
        info: pdfData.info,
        metadata: pdfData.metadata
      };
    } catch (error) {
      console.error('Error extracting text from PDF:', error);
      throw error;
    }
  }

  /**
   * Process PDF page by page and extract content
   */
  async processPDFByPages(pdfUrl) {
    try {
      console.log(`Processing PDF by pages: ${pdfUrl}`);
      
      // Use dynamic import for node-fetch and require for pdf-parse
      const { default: fetch } = await import('node-fetch');
      const pdf = require('pdf-parse');
      
      // Download the PDF
      const response = await fetch(pdfUrl);
      if (!response.ok) {
        throw new Error(`Failed to download PDF: ${response.status} ${response.statusText}`);
      }

      const buffer = await response.buffer();
      
      // Parse PDF with standard options - pdf-parse doesn't have page-by-page rendering like I initially tried
      // It processes the entire PDF and extracts all text at once
      const pdfData = await pdf(buffer);

      return {
        fullText: pdfData.text,
        numPages: pdfData.numpages,
        info: pdfData.info,
        metadata: pdfData.metadata
      };
    } catch (error) {
      console.error('Error processing PDF by pages:', error);
      // Fallback to simple text extraction
      return await this.extractTextFromPDF(pdfUrl);
    }
  }

  /**
   * Chunk text into overlapping segments for better context preservation
   */
  chunkText(text, chunkSize = 1000, overlap = 200) {
    const chunks = [];
    const sentences = text.split(/[.!?]+/).filter(sentence => sentence.trim().length > 0);
    
    let currentChunk = '';
    let currentSize = 0;

    for (const sentence of sentences) {
      const sentenceLength = sentence.trim().length;
      
      if (currentSize + sentenceLength > chunkSize && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        
        // Create overlap by keeping last few words
        const words = currentChunk.split(' ');
        const overlapWords = words.slice(-Math.floor(overlap / 10));
        currentChunk = overlapWords.join(' ') + ' ' + sentence.trim();
        currentSize = currentChunk.length;
      } else {
        currentChunk += (currentChunk ? ' ' : '') + sentence.trim();
        currentSize = currentChunk.length;
      }
    }

    if (currentChunk.trim().length > 0) {
      chunks.push(currentChunk.trim());
    }

    return chunks.filter(chunk => chunk.length > 50); // Filter out very short chunks
  }

  /**
   * Process PDF and create structured chunks with metadata
   */
  async processPDFAndCreateChunks(pdfUrl, billId, title) {
    try {
      console.log(`Starting PDF processing for bill: ${billId}`);
      
      // Extract full text from PDF
      const pdfData = await this.processPDFByPages(pdfUrl);
      const fullText = pdfData.fullText;

      if (!fullText || fullText.trim().length === 0) {
        throw new Error('No text content extracted from PDF');
      }

      console.log(`Extracted ${fullText.length} characters from ${pdfData.numPages} pages`);

      // Clean up the text
      const cleanedText = this.cleanText(fullText);
      
      // Create chunks from the full text
      const chunks = this.chunkText(cleanedText, this.chunkSize, this.overlap);
      
      console.log(`Created ${chunks.length} chunks from PDF content`);

      // Create structured chunk objects with metadata
      const structuredChunks = chunks.map((chunk, index) => ({
        id: `${billId}-chunk-${index}`,
        billId: billId,
        title: title,
        content: chunk,
        chunkIndex: index,
        totalChunks: chunks.length,
        metadata: {
          source: 'pdf',
          pdfUrl: pdfUrl,
          numPages: pdfData.numPages,
          extractedAt: new Date().toISOString(),
          chunkSize: chunk.length,
          chunkMethod: 'sentence-based-overlap'
        }
      }));

      return {
        chunks: structuredChunks,
        totalChunks: chunks.length,
        originalLength: fullText.length,
        cleanedLength: cleanedText.length,
        pdfMetadata: {
          numPages: pdfData.numPages,
          info: pdfData.info,
          metadata: pdfData.metadata
        }
      };

    } catch (error) {
      console.error('Error processing PDF and creating chunks:', error);
      throw error;
    }
  }

  /**
   * Clean and normalize text content
   */
  cleanText(text) {
    return text
      // Remove excessive whitespace
      .replace(/\s+/g, ' ')
      // Remove special characters that might interfere with processing
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '')
      // Normalize line breaks
      .replace(/\r\n/g, ' ')
      .replace(/\r/g, ' ')
      .replace(/\n/g, ' ')
      // Remove multiple spaces
      .replace(/ +/g, ' ')
      // Trim
      .trim();
  }

  /**
   * Extract key sections from bill text
   */
  extractBillSections(text) {
    const sections = {
      title: '',
      preamble: '',
      provisions: [],
      schedules: [],
      definitions: ''
    };

    try {
      // Extract title (usually at the beginning)
      const titleMatch = text.match(/^([A-Z\s,]+(?:BILL|ACT))/i);
      if (titleMatch) {
        sections.title = titleMatch[1].trim();
      }

      // Extract preamble (text before first section)
      const preambleMatch = text.match(/^(.*?)(?:SECTION\s+1|1\.\s)/is);
      if (preambleMatch) {
        sections.preamble = preambleMatch[1].replace(sections.title, '').trim();
      }

      // Extract sections/provisions
      const sectionMatches = text.match(/(?:SECTION|Section)\s+\d+[^]*?(?=(?:SECTION|Section)\s+\d+|\n\n|$)/gi);
      if (sectionMatches) {
        sections.provisions = sectionMatches.map(section => section.trim());
      }

      // Extract definitions
      const definitionsMatch = text.match(/(?:DEFINITIONS?|Definitions?)[^]*?(?=(?:SECTION|Section|\n\n))/i);
      if (definitionsMatch) {
        sections.definitions = definitionsMatch[0].trim();
      }

    } catch (error) {
      console.warn('Error extracting bill sections:', error);
      // Return basic structure if extraction fails
    }

    return sections;
  }

  /**
   * Analyze PDF content and extract key information
   */
  async analyzePDFContent(pdfUrl, billId, title) {
    try {
      const pdfData = await this.processPDFByPages(pdfUrl);
      const cleanedText = this.cleanText(pdfData.fullText);
      const sections = this.extractBillSections(cleanedText);
      
      return {
        analysis: {
          billId,
          title,
          totalLength: cleanedText.length,
          numPages: pdfData.numPages,
          sections: sections,
          extractedAt: new Date().toISOString()
        },
        fullText: cleanedText,
        metadata: pdfData
      };
    } catch (error) {
      console.error('Error analyzing PDF content:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const pdfProcessor = new PDFProcessor();
