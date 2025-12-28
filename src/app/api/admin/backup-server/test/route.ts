import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { cookies } from "next/headers";

interface PanelConfig {
  domain: string;
  port: number;
  basePath: string;
  username: string;
  password: string;
  useHttps: boolean;
}

// POST - Test backup panel connection
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("session_token")?.value;

    if (!sessionToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Verify admin session
    const { data: session } = await supabase
      .from("sessions")
      .select("user_id, expires_at")
      .eq("token", sessionToken)
      .single();

    if (!session || new Date(session.expires_at) < new Date()) {
      return NextResponse.json({ error: "Session expired" }, { status: 401 });
    }

    // Check if user is admin
    const { data: user } = await supabase
      .from("users")
      .select("is_admin")
      .eq("id", session.user_id)
      .single();

    if (!user?.is_admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const panelConfig: PanelConfig = await request.json();

    if (!panelConfig.domain || !panelConfig.username || !panelConfig.password) {
      return NextResponse.json(
        { error: "Domain, username, and password are required" },
        { status: 400 }
      );
    }

    // Build URL
    const protocol = panelConfig.useHttps ? "https" : "http";
    const baseUrl = `${protocol}://${panelConfig.domain}:${panelConfig.port}${panelConfig.basePath || ""}`;
    const loginUrl = `${baseUrl}/login`;

    console.log(`[Test] Testing connection to: ${loginUrl}`);

    // Try to login
    const response = await fetch(loginUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        username: panelConfig.username,
        password: panelConfig.password,
      }).toString(),
    });

    // Check for session cookie
    const responseCookies: string[] = [];
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() === "set-cookie") {
        responseCookies.push(value);
      }
    });

    let sessionCookie: string | null = null;
    for (const cookie of responseCookies) {
      const match = cookie.match(/3x-ui=([^;]+)/);
      if (match) {
        sessionCookie = `3x-ui=${match[1]}`;
        break;
      }
    }

    // Try to parse response
    let loginSuccess = false;
    let message = "";

    try {
      const data = await response.json();
      loginSuccess = data.success === true;
      message = data.msg || "";
    } catch {
      // Not JSON response
    }

    if (loginSuccess && sessionCookie) {
      // Try to get inbounds to verify full access
      const inboundsUrl = `${baseUrl}/panel/api/inbounds/list`;
      const inboundsResponse = await fetch(inboundsUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Cookie: sessionCookie,
        },
      });

      if (inboundsResponse.ok) {
        const inboundsData = await inboundsResponse.json();
        if (inboundsData.success) {
          const inboundCount = inboundsData.obj?.length || 0;
          let clientCount = 0;

          // Count total clients
          for (const inbound of inboundsData.obj || []) {
            try {
              const settings = JSON.parse(inbound.settings);
              clientCount += settings.clients?.length || 0;
            } catch {
              // Invalid settings
            }
          }

          return NextResponse.json({
            success: true,
            message: `Connected successfully! Found ${inboundCount} inbounds with ${clientCount} total clients.`,
          });
        }
      }

      return NextResponse.json({
        success: true,
        message: "Login successful, but couldn't fetch inbounds",
      });
    }

    return NextResponse.json({
      success: false,
      message: message || "Login failed - invalid credentials or panel unreachable",
    });
  } catch (error) {
    console.error("Test connection error:", error);
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : "Connection failed",
    });
  }
}
