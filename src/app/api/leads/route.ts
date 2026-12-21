import { NextRequest } from "next/server";
import { handleCreateLeadPost } from "@/lib/leads/lead-service";

export async function POST(request: NextRequest) {
  return handleCreateLeadPost(request);
}
