
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import mongoose from "mongoose";

const createAuth = () => {
  const db = mongoose.connection.db;

  if (!db) {
    throw new Error("MongoDB database connection is not ready");
  }

  return betterAuth({
    database: mongodbAdapter(db),

    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,

    trustedOrigins: [process.env.CLIENT_URL],

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
    },

    advanced: {
      useSecureCookies: true,
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
        httpOnly: true,
        path: "/",
      },
    },

    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: true,
        },
        phone: {
          type: "string",
          required: false,
        },
        district: {
          type: "string",
          required: false,
        },
        farmName: {
          type: "string",
          required: false,
        },
        isVerified: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
      },
    },

    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const requestedRole =
              user.role === "operator" ? "operator" : "user";

            return {
              data: {
                ...user,
                role: requestedRole,
                isVerified: false,
              },
            };
          },
        },
      },
    },

    plugins: [jwt()],
  });
};

export default createAuth;
