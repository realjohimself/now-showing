import { RequestHandler } from "express";
import { getSession, Session } from "./sessionStore";
import { SESSION_COOKIE_NAME } from "../routes/auth";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      session?: Session;
    }
  }
}

export const requireAuth: RequestHandler = (req, res, next) => {
  const session = getSession(req.cookies?.[SESSION_COOKIE_NAME]);
  if (!session) {
    res.status(401).json({ error: "Not logged in." });
    return;
  }
  req.session = session;
  next();
};
