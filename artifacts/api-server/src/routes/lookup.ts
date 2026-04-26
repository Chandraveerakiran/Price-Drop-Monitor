import { Router, type IRouter } from "express";
import { LookupProductBody, LookupProductResponse } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { scrapeProduct, ScraperError } from "../lib/scraper";

const router: IRouter = Router();

router.post("/lookup", requireAuth, async (req, res) => {
  const parsed = LookupProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "URL is required" });
    return;
  }
  try {
    const product = await scrapeProduct(parsed.data.url);
    const data = LookupProductResponse.parse({
      store: product.store,
      title: product.title,
      imageUrl: product.imageUrl,
      currentPrice: product.currentPrice,
      currency: product.currency,
      productUrl: product.productUrl,
    });
    res.json(data);
  } catch (err) {
    if (err instanceof ScraperError) {
      const status = err.code === "UNSUPPORTED_STORE" ? 400 : 502;
      res.status(status).json({ error: err.message, code: err.code });
      return;
    }
    req.log.error({ err }, "Lookup failed");
    res
      .status(500)
      .json({ error: "Failed to look up product. Please try again." });
  }
});

export default router;
