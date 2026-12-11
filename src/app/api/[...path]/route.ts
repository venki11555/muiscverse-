import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

async function proxyRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const origin = (
    process.env.MUSICVERSE_API_ORIGIN ||
    process.env.PYTHON_MUSIC_API_URL ||
    "http://127.0.0.1:8000"
  ).replace(/\/+$/, "");
  const targetUrl = new URL(`${origin}/api/${path.join("/")}`);
  targetUrl.search = request.nextUrl.search;

  try {
    const res = await fetch(targetUrl.toString(), {
      method: request.method,
      headers: {
        Accept: request.headers.get("accept") || "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(path.includes("import-link") ? 45000 : 25000),
    });

    const contentType = res.headers.get("content-type") || "application/json";
    const body = await res.arrayBuffer();
    return new NextResponse(body, {
      status: res.status,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { detail: "Music API backend is not reachable at " + origin },
      { status: 502 }
    );
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, context);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, context);
}
