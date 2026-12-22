import { sampleCsv } from "@/lib/intake";
import { withSession } from "@/lib/session";

export async function GET(request: Request) {
  return withSession(request, async () => {
  return new Response(sampleCsv(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ncrp-tn-upload-demo.csv"',
    },
  });
  });
}
