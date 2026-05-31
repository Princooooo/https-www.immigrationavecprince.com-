import { Router, type IRouter } from "express";
import healthRouter from "./health";
import servicesRouter from "./services";
import appointmentsRouter from "./appointments";
import checkoutRouter from "./checkout";
import contactRouter from "./contact";
import testimonialsRouter from "./testimonials";
import faqsRouter from "./faqs";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(servicesRouter);
router.use(appointmentsRouter);
router.use(checkoutRouter);
router.use(contactRouter);
router.use(testimonialsRouter);
router.use(faqsRouter);
router.use(adminRouter);

export default router;
