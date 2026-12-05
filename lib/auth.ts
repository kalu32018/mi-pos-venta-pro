/**
 * App code — preserve the public API and behavior described below.
 *
 * Shipped v2 better-auth configuration. The hooks.before middleware (backfills
 * `name` from email), bearer() plugin (mobile Authorization: Bearer flow),
 * trustedOrigins list, and socialProviders block are ALL load-bearing. A prior
 * AI removed the name backfill and broke every signup with [body.name]
 * validation errors. DO NOT simplify this config without understanding why each
 * piece is present.
 *
 *   Safe:   add user fields to `user.additionalFields`, tune session options.
 *   Unsafe: removing hooks.before, the bearer plugin, or trustedOrigins;
 *           changing cookie attributes (mobile iframes need sameSite:'none',
 *           which requires Secure, and browsers drop Secure cookies over
 *           plain http, so an http:// app URL gets Lax cookies instead);
 *           changing the database pool; hand-editing the
 *           socialProviders block (a provider turns on when its OAuth
 *           credential env vars are set).
 */
import { Pool, neonConfig } from "@neondatabase/serverless";
import { argon2Verify } from "argon2-wasm-edge";
import { betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { verifyPassword } from "better-auth/crypto";
import { bearer } from "better-auth/plugins";
import { createHash } from "crypto";
import { headers as nextHeaders } from "next/headers";
import ws from "ws";
import sql from "@/app/api/utils/sql";

neonConfig.webSocketConstructor = ws;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const trustedOrigins = Array.from(
  new Set(
    [
      process.env.BETTER_AUTH_URL,
      process.env.APP_URL,
      ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ].filter((v): v is string => Boolean(v))
  )
);

const socialProviders = {
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        },
      }
    : {}),
  ...(process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_SECRET
    ? {
        apple: {
          clientId: process.env.APPLE_CLIENT_ID,
          clientSecret: process.env.APPLE_CLIENT_SECRET,
          ...(process.env.APPLE_APP_BUNDLE_IDENTIFIER
            ? {
                appBundleIdentifier: process.env.APPLE_APP_BUNDLE_IDENTIFIER,
              }
            : {}),
        },
      }
    : {}),
};

async function verifyCompatiblePassword({
  hash,
  password,
}: {
  hash: string;
  password: string;
}) {
  if (hash.startsWith("$argon2")) {
    return argon2Verify({
      hash,
      password,
    });
  }

  return verifyPassword({
    hash,
    password,
  });
}

// SameSite=None (needed to sign in inside an iframe) requires Secure, and
// browsers drop Secure cookies over plain http (some allow them on
// localhost). Only an http:// auth URL switches to Lax without Secure.
const useSecureCookies =
  !(process.env.BETTER_AUTH_URL ?? process.env.APP_URL)?.startsWith('http://');

const baseAuth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? process.env.APP_URL,
  database: pool,
  trustedOrigins,
  socialProviders,
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    password: {
      verify: verifyCompatiblePassword,
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;
      const body = ctx.body as { email?: unknown; name?: unknown } | undefined;
      if (!body || typeof body.email !== "string") return;
      if (typeof body.name === "string" && body.name.trim().length > 0) return;
      const derived = body.email.split("@")[0];
      body.name = derived && derived.length > 0 ? derived : "User";
    }),
  },
  advanced: {
    useSecureCookies,
    cookiePrefix: "better-auth",
    defaultCookieAttributes: {
      sameSite: useSecureCookies ? "none" : "lax",
      secure: useSecureCookies,
      httpOnly: true,
      path: "/",
    },
    cookies: {
      sessionToken: {
        attributes: {
          sameSite: useSecureCookies ? "none" : "lax",
          secure: useSecureCookies,
        },
      },
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 60 * 24 * 7,
    },
  },
  user: {
    additionalFields: {
      image: {
        type: "string",
        required: false,
      },
    },
  },
  plugins: [bearer()],
});

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function readTokenFromHeaderSource(hdrs: unknown): string | null {
  if (!hdrs) return null;

  // Si pasaron el objeto Request completo en vez de { headers }
  if (typeof (hdrs as Request).headers?.get === "function") {
    hdrs = (hdrs as Request).headers;
  }

  let authHeader = "";
  let cookieHeader = "";

  if (typeof (hdrs as Headers).get === "function") {
    authHeader = (hdrs as Headers).get("authorization") || "";
    cookieHeader = (hdrs as Headers).get("cookie") || "";
  } else if (typeof hdrs === "object" && hdrs !== null) {
    const obj = hdrs as Record<string, string>;
    authHeader = obj["authorization"] || obj["Authorization"] || "";
    cookieHeader = obj["cookie"] || obj["Cookie"] || "";
  }

  const bearerClean = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (bearerClean) return bearerClean;

  if (cookieHeader) {
    const match = cookieHeader.match(/(?:^|;\s*)app_session_token=([^;]+)/);
    if (match && match[1]) {
      return decodeURIComponent(match[1].trim());
    }
  }

  return null;
}

async function resolveCustomSession(context?: unknown) {
  try {
    let rawToken: string | null = null;

    if (context && typeof context === "object") {
      const ctxObj = context as { headers?: unknown };
      rawToken = readTokenFromHeaderSource(ctxObj.headers ?? context);
    }

    // Si la ruta no pasó headers explícitamente, los leemos de next/headers
    if (!rawToken) {
      try {
        const h = await nextHeaders();
        rawToken = readTokenFromHeaderSource(h);
      } catch {
        // Ignorar si fuera de contexto de request
      }
    }

    if (!rawToken) return null;

    const rows = await sql`
      SELECT u.id, u.email, u.first_name, u.last_name, u.second_last_name, s.id AS session_id, s.expires_at
      FROM auth_sessions s
      JOIN app_users u ON u.id = s.user_id
      WHERE s.token = ${hashToken(rawToken)} AND s.expires_at > NOW()
      LIMIT 1
    `;

    const user = rows[0];
    if (!user) return null;

    const fullName = [user.first_name, user.last_name, user.second_last_name]
      .filter(Boolean)
      .join(" ");

    return {
      session: {
        id: String(user.session_id),
        userId: user.id,
        token: rawToken,
        expiresAt: new Date(user.expires_at),
      },
      user: {
        id: user.id,
        email: user.email,
        name: fullName || user.email,
        emailVerified: true,
        image: null,
      },
    };
  } catch (error) {
    console.error("Error en resolveCustomSession:", error);
    return null;
  }
}

const apiProxy = new Proxy(baseAuth.api, {
  get(target, prop, receiver) {
    if (prop === "getSession") {
      return async (context?: unknown) => {
        const custom = await resolveCustomSession(context);
        if (custom) return custom;
        try {
          return await target.getSession(
            context as Parameters<typeof target.getSession>[0]
          );
        } catch {
          return null;
        }
      };
    }
    const value = Reflect.get(target, prop, receiver);
    return typeof value === "function" ? value.bind(target) : value;
  },
});

export const auth = new Proxy(baseAuth, {
  get(target, prop, receiver) {
    if (prop === "api") return apiProxy;
    const value = Reflect.get(target, prop, receiver);
    return typeof value === "function" ? value.bind(target) : value;
  },
});

export type Session = typeof baseAuth.$Infer.Session;