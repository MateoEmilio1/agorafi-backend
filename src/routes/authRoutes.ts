import { Router } from "express";
import {
  logoutUser,
  requestOtp,
  validateToken,
  verifyOtp,
} from "../controllers/authController";

const router = Router();

router.post("/request-otp", requestOtp);
router.post("/verify-otp", verifyOtp);
router.get("/validate-token", (req, res, next) => {
  validateToken(req, res).catch(next);
});
router.post("/logout", logoutUser);

export default router;
