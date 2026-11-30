import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const s = createClient(url, key);

const { data, error } = await s.storage.listBuckets();
if (error) {
  console.log("STORAGE ERROR:", error.message);
} else {
  console.log("Buckets:", data?.map((b) => `${b.name}(${b.public ? "public" : "private"})`).join(", "));
}
