import { NextRequest } from "next/server";
import { handleCreateReportPost } from "@/lib/reports/report-service";

export async function POST(request: NextRequest) {
  return handleCreateReportPost(request);
}
