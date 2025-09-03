import * as cheerio from "cheerio";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');
  const search = searchParams.get('search') || '';

  const baseUrl = "https://prsindia.org";
  const url = `${baseUrl}/billtrack/`;
  
  try {
    const response = await fetch(url, { cache: "no-store" });
    const body = await response.text();
    const $ = cheerio.load(body);

    let allBills = [];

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

    // Filter bills based on search term
    if (search) {
      allBills = allBills.filter(bill => 
        bill.title.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Calculate pagination
    const totalBills = allBills.length;
    const totalPages = Math.ceil(totalBills / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedBills = allBills.slice(startIndex, endIndex);

    // Step 2: Fetch PDF links only for the current page bills
    const billsWithPdfs = await Promise.all(
      paginatedBills.map(async (bill) => {
        try {
          const res = await fetch(bill.link);
          const html = await res.text();
          const $$ = cheerio.load(html);

          const pdfLink = $$("a[href$='.pdf']").attr("href");
          if (pdfLink) {
            bill.pdf = pdfLink.startsWith("http") ? pdfLink : baseUrl + pdfLink;
          }
          return bill;
        } catch (err) {
          console.error(`Error fetching ${bill.link}:`, err);
          return bill;
        }
      })
    );

    return new Response(JSON.stringify({
      bills: billsWithPdfs,
      pagination: {
        currentPage: page,
        totalPages,
        totalBills,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    }), {
      headers: { "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error scraping bills:", error);
    return new Response(JSON.stringify({ 
      error: "Failed to fetch bills",
      bills: [],
      pagination: {
        currentPage: 1,
        totalPages: 0,
        totalBills: 0,
        hasNextPage: false,
        hasPrevPage: false
      }
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
