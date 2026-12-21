import { ImageResponse } from "next/og";
import { renderReportOgElement } from "@/lib/reports/og-card";
import { getPublicReportLookup } from "@/lib/reports/report-service";

export const alt = "TokenWise LLM Cost Optimization Report";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lookup = await getPublicReportLookup(id);
  const report = lookup.status === "found" ? lookup.report : null;

  return new ImageResponse(renderReportOgElement(report), {
    ...size,
  });
}
