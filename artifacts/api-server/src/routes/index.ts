import { Router, type IRouter } from "express";
import healthRouter from "./health";
import lookupRouter from "./lookup";
import trackersRouter from "./trackers";
import notificationsRouter from "./notifications";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(lookupRouter);
router.use(trackersRouter);
router.use(notificationsRouter);
router.use(statsRouter);

export default router;
