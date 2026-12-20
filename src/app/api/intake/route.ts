import { NextRequest } from "next/server";
import {
  handleIntakePost,
  handleIntakeStatus,
} from "@/lib/ai/intake-service";

export async function GET() {
  return handleIntakeStatus();
}

export async function POST(request: NextRequest) {
  return handleIntakePost(request);
}
