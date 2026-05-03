import { Router, type IRouter } from "express";
import healthRouter from "./health";
import razorpayRouter from "./razorpay";
import otpRouter from "./otp";

const router: IRouter = Router();

router.use(healthRouter);
router.use(razorpayRouter);
router.use(otpRouter);

export default router;
