import "./env.js";
import { ExpressAuth, getSession } from "@auth/express";
import GitHub from "@auth/express/providers/github";

export const authConfig = {
  providers: [GitHub],
  trustHost: true,
  secret: process.env.AUTH_SECRET,
  callbacks: {
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
};

export const authHandler = ExpressAuth(authConfig);

export async function requireAuth(req, res, next) {
  try {
    const session = await getSession(req, authConfig);
    if (!session?.user?.id) {
      return res.status(401).json({ error: "Sign in required." });
    }
    req.user = session.user;
    return next();
  } catch (error) {
    console.error(error);
    return res.status(401).json({ error: "Sign in required." });
  }
}
