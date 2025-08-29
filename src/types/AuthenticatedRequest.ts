// types/AuthenticatedRequest.ts
import { Request } from "express";

export interface AuthenticatedRequestWithUser extends Request {
  user: {
    id: string;
    email: string;
    role: string;
  };
}
