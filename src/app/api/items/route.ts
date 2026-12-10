import { NextRequest, NextResponse } from "next/server";
import { orchestrateItemSubmission } from "@/lib/agents/orchestrator";
import { getSessionActor } from "@/lib/auth/session";
import { checkRateLimit, getClientIpKey } from "@/lib/security/rate-limit";
import { getRepository } from "@/lib/storage";
import type { ItemStatus, ItemType } from "@/lib/types";
import { createItemSchema, itemTypeSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const repo = getRepository();
  const typeParam = req.nextUrl.searchParams.get("type");
  const statusParam = req.nextUrl.searchParams.get("status") as ItemStatus | null;

  let type: ItemType | undefined;
  if (typeParam) {
    const parsedType = itemTypeSchema.safeParse(typeParam);
    if (!parsedType.success) {
      return NextResponse.json({ error: "Invalid type parameter" }, { status: 400 });
    }
    type = parsedType.data;
  }

  const [items, zones] = await Promise.all([
    repo.listItems({ type, status: statusParam ?? undefined }),
    repo.getCampusZones(),
  ]);

  return NextResponse.json({
    backend: repo.backend,
    items,
    zones,
  });
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(getClientIpKey(req.headers, "create-item"), 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a moment." },
      { status: 429 }
    );
  }

  const actor = await getSessionActor();
  if (!actor.authenticated) {
    return NextResponse.json(
      { error: "Authentication required to submit a report." },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await orchestrateItemSubmission({
      actor,
      ...parsed.data,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create report" },
      { status: 500 }
    );
  }
}
