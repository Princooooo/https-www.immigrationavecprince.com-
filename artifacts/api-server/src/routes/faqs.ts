import { Router, type IRouter } from "express";
import { db, faqsTable } from "@workspace/db";
import { asc } from "drizzle-orm";
import { ListFaqsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/faqs", async (_req, res): Promise<void> => {
  const faqs = await db
    .select()
    .from(faqsTable)
    .orderBy(asc(faqsTable.sortOrder), asc(faqsTable.id));

  res.json(ListFaqsResponse.parse(faqs));
});

export default router;
