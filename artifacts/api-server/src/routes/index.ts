import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import emergenciesRouter from "./emergencies";
import ambulancesRouter from "./ambulances";
import hospitalRouter from "./hospital";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(emergenciesRouter);
router.use(ambulancesRouter);
router.use(hospitalRouter);

export default router;
