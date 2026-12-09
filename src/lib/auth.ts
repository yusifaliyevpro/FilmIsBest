import { passkey } from "@better-auth/passkey";
import { prismaAdapter } from "@prisma/orm-better-auth";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { db } from "@/prisma/db";
import { serverEnv } from "./env.server";

const authOrigin = serverEnv.BETTER_AUTH_URL.replace(/\/+$/, "");

export const auth = betterAuth({
  database: prismaAdapter(db),
  plugins: [
    admin(),
    passkey({
      rpID: new URL(authOrigin).hostname,
      rpName: "FilmIsBest",
      origin: authOrigin,
    }),
  ],
  advanced: {
    database: {
      generateId: false,
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["github"],
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24 * 15, // 15 days
  },
  rateLimit: {
    enabled: true,
    storage: "database",
  },
  socialProviders: {
    github: {
      clientId: serverEnv.GITHUB_CLIENT_ID,
      clientSecret: serverEnv.GITHUB_CLIENT_SECRET,
      overrideUserInfoOnSignIn: true,
      disableSignUp: true,
    },
  },
});
