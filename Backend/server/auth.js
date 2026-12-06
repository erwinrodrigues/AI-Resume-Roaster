import "./env.js";
import { ExpressAuth, getSession } from "@auth/express";
import GitHub from "@auth/express/providers/github";

const frontendUrl = "https://frontend-eta-amber-39.vercel.app";
const crossSiteCookie = {
  options: {
    sameSite: "none",
    secure: true,
  },
};

export const authConfig = {
  trustHost: true,
  secret: process.env.AUTH_SECRET,
  providers: [
    GitHub({
      clientId: process.env.AUTH_GITHUB_ID,
      clientSecret: process.env.AUTH_GITHUB_SECRET,
    }),
  ],
  cookies: {
    sessionToken: crossSiteCookie,
    callbackUrl: crossSiteCookie,
    csrfToken: crossSiteCookie,
    pkceCodeVerifier: crossSiteCookie,
    state: crossSiteCookie,
    nonce: crossSiteCookie,
  },
  callbacks: {
    redirect({ url }) {
      if (url.startsWith(frontendUrl)) return url;
      if (url.startsWith("http://localhost:5173")) return url;
      if (url.startsWith("http://127.0.0.1:5173")) return url;
      return frontendUrl;
    },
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
