
import "server-only";

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error(
    "Supabase admin environment variables are missing."
  );
}

if (!supabaseUrl.startsWith("https://")) {
  throw new Error("Invalid Supabase project URL.");
}

const isSecretKey = serviceRoleKey.startsWith("sb_secret_");
const isLegacyServiceRoleKey =
  serviceRoleKey.startsWith("eyJ");

if (!isSecretKey && !isLegacyServiceRoleKey) {
  throw new Error(
    "Invalid Supabase admin key. Use the Secret key or legacy service_role key."
  );
}

export const supabaseAdmin = createClient(
  supabaseUrl,
  serviceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: {
        "X-Client-Info": "creatorly-admin",
      },
    },
  }
);

console.log(
  "Supabase Admin initialized:",
  isSecretKey ? "Secret key detected" : "Legacy service_role key detected"
);
