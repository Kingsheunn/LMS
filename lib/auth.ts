import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./db";
import { sendAuthEmail } from "./auth-email";

export const authConfig = {
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }: { user: { email: string }; url: string }) => {
      await sendAuthEmail(user.email, url, "reset");
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, url }: { user: { email: string }; url: string }) => {
      await sendAuthEmail(user.email, url, "verification");
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "STUDENT",
        input: false, // Prevent client from setting this - security
      },
      isApproved: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false, // Prevent client from setting approval state - security
      },
    },
  },
} as const;

export const auth = betterAuth(authConfig);
