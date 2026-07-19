import { Router, type IRouter } from "express";
import healthRouter from "./health";
import stadiumsRouter from "./stadiums";
import teamsRouter from "./teams";
import matchesRouter from "./matches";
import gatesRouter from "./gates";
import crowdAlertsRouter from "./crowd-alerts";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(stadiumsRouter);
router.use(teamsRouter);
router.use(matchesRouter);
router.use(gatesRouter);
router.use(crowdAlertsRouter);
router.use(dashboardRouter);

export default router;
