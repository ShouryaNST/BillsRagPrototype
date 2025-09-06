import express from 'express';
import * as cheerio from "cheerio";

const router = express.Router();

router.get('/', async (req, res) => {
  const baseUrl = "https://prsindia.org";
  const url = `${baseUrl}/billtrack/`;
  
  // Get pagination parameters from query
  const page = parseInt(req.query.page || '1', 10);
  const limit = parseInt(req.query.limit || '10', 10);
  const skip = (page - 1) * limit;

  try {
    const response = await fetch(url, { cache: "no-store" });
    const body = await response.text();
    const $ = cheerio.load(body);

    const allBills = [];

    // Step 1: Collect all bill titles + detail page links
    $(".view-content .views-row").each((i, el) => {
      const billTitle = $(el).find("a").first().text().trim();
      const detailLink = $(el).find("a").first().attr("href");

      if (billTitle && detailLink) {
        allBills.push({
          id: i + 1,
          title: billTitle,
          link: baseUrl + detailLink,
          pdf: null,
        });
      }
    });

    // Step 2: Get only the bills for current page
    const paginatedBills = allBills.slice(skip, skip + limit);

    // Step 3: Fetch PDFs only for the current page bills
    for (const bill of paginatedBills) {
      try {
        const billRes = await fetch(bill.link);
        const html = await billRes.text();
        const $$ = cheerio.load(html);

        const pdfLink = $$("a[href$='.pdf']").attr("href");
        if (pdfLink) {
          bill.pdf = pdfLink.startsWith("http") ? pdfLink : baseUrl + pdfLink;
        }
      } catch (err) {
        console.error(`Error fetching ${bill.link}:`, err);
      }
    }

    const totalBills = allBills.length;
    const hasMore = skip + limit < totalBills;

    console.log(`Page ${page}: ${paginatedBills.length} bills, hasMore: ${hasMore}`);

    res.json({
      bills: paginatedBills,
      pagination: {
        page,
        limit,
        total: totalBills,
        hasMore,
        totalPages: Math.ceil(totalBills / limit)
      }
    });
  } catch (error) {
    console.error("Error scraping bills:", error);
    res.status(500).json({ 
      error: "Failed to fetch bills",
      bills: [],
      pagination: {
        page,
        limit,
        total: 0,
        hasMore: false,
        totalPages: 0
      }
    });
  }
});

export default router;