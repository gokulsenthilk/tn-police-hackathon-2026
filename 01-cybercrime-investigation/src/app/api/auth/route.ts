import { NextRequest, NextResponse } from "next/server";
import { DEMO_USERS } from "@/lib/seedData";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = String(body?.username || "").trim().toLowerCase();
    const password = String(body?.password || "");

    const user = DEMO_USERS.find((u) => u.username.toLowerCase() === username);
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Invalid username or password." },
        { status: 401 }
      );
    }

    const expected = user.passwordHash.replace(/^demo:/, "");
    if (password !== expected) {
      return NextResponse.json(
        { ok: false, error: "Invalid username or password." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      ok: true,
      user: {
        username: user.username,
        displayName: user.displayName,
        badgeId: user.badgeId,
        role: user.role,
        station: user.station,
        district: user.district,
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Malformed request." }, { status: 400 });
  }
}
