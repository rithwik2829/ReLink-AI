import { isSupabaseConfigured } from "@/lib/env";
import { LocalDemoRepository } from "./local-demo-store";
import type { FindrRepository } from "./repository";
import { SupabaseRepository } from "./supabase-repository";

export function getRepository(): FindrRepository {
  if (isSupabaseConfigured()) {
    return new SupabaseRepository();
  }
  return new LocalDemoRepository();
}
