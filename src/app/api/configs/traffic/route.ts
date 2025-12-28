import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { cookies } from "next/headers";
import { panelLogin } from "@/lib/panel-api";

interface ClientTrafficResponse {
  success: boolean;
  msg: string;
  obj: {
    id: number;
    inboundId: number;
    enable: boolean;
    email: string;
    uuid: string;
    subId: string;
    up: number;
    down: number;
    allTime: number;
    expiryTime: number;
    total: number;
    reset: number;
    lastOnline: number;
  } | null;
}

// GET - Get client traffic from 3X-UI panel
export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("session_token")?.value;

    if (!sessionToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Verify session
    const { data: session } = await supabase
      .from("sessions")
      .select("user_id, expires_at")
      .eq("token", sessionToken)
      .single();

    if (!session || new Date(session.expires_at) < new Date()) {
      return NextResponse.json({ error: "Session expired" }, { status: 401 });
    }

    // Get configId from query params
    const { searchParams } = new URL(request.url);
    const configId = searchParams.get("configId");

    if (!configId) {
      return NextResponse.json(
        { error: "Config ID is required" },
        { status: 400 }
      );
    }

    // Get config to verify ownership and get server details + panel_email
    const { data: config, error: configError } = await supabase
      .from("configs")
      .select(`
        id,
        user_id,
        config_type,
        server_id,
        panel_email,
        servers:server_id(
          id,
          name,
          server_type,
          panel_domain,
          panel_port,
          panel_base_path,
          panel_username,
          panel_password,
          panel_use_https
        )
      `)
      .eq("id", configId)
      .eq("user_id", session.user_id)
      .single();

    if (configError || !config) {
      return NextResponse.json({ error: "Config not found" }, { status: 404 });
    }

    // Check if panel_email exists
    const panelEmail = config.panel_email;
    if (!panelEmail) {
      return NextResponse.json(
        { error: "Panel email not configured for this config" },
        { status: 400 }
      );
    }

    // For torrent configs, try to find a torrent server to fetch traffic from
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let serverData = config.servers as any;

    if (config.config_type === "torrent") {
      // Look for a torrent server with panel credentials
      const { data: torrentServer } = await supabase
        .from("servers")
        .select(`
          id,
          name,
          server_type,
          panel_domain,
          panel_port,
          panel_base_path,
          panel_username,
          panel_password,
          panel_use_https
        `)
        .eq("server_type", "torrent")
        .not("panel_domain", "is", null)
        .not("panel_username", "is", null)
        .not("panel_password", "is", null)
        .limit(1)
        .single();

      if (torrentServer) {
        serverData = torrentServer;
      }
    }

    const server = {
      id: serverData?.id as string,
      name: serverData?.name as string,
      panel_domain: serverData?.panel_domain as string | null,
      panel_port: serverData?.panel_port as number | null,
      panel_base_path: serverData?.panel_base_path as string | null,
      panel_username: serverData?.panel_username as string | null,
      panel_password: serverData?.panel_password as string | null,
      panel_use_https: serverData?.panel_use_https as boolean | null,
    };

    if (!server.panel_domain || !server.panel_username || !server.panel_password) {
      return NextResponse.json(
        { error: "Server panel not configured" },
        { status: 400 }
      );
    }

    // Build panel credentials
    const credentials = {
      domain: server.panel_domain,
      port: server.panel_port || 2053,
      basePath: server.panel_base_path || "",
      username: server.panel_username,
      password: server.panel_password,
      useHttps: server.panel_use_https !== false,
    };

    // Login to panel
    const loginResult = await panelLogin(credentials);
    if (!loginResult.success || !loginResult.cookie) {
      return NextResponse.json(
        { error: "Failed to connect to panel: " + loginResult.message },
        { status: 500 }
      );
    }

    // Build panel URL
    const useHttps = credentials.useHttps !== false;
    const protocol = useHttps ? "https" : "http";
    const basePath = credentials.basePath
      ? credentials.basePath.startsWith("/")
        ? credentials.basePath
        : `/${credentials.basePath}`
      : "";
    const cleanBasePath = basePath.endsWith("/") ? basePath.slice(0, -1) : basePath;
    const baseUrl = `${protocol}://${credentials.domain}:${credentials.port}${cleanBasePath}`;

    // Fetch client traffic using panel_email from database
    const trafficUrl = `${baseUrl}/panel/api/inbounds/getClientTraffics/${encodeURIComponent(panelEmail)}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(trafficUrl, {
      method: "GET",
      headers: {
        Cookie: loginResult.cookie,
        Accept: "application/json",
      },
      signal: controller.signal,
      // @ts-expect-error - Node.js specific option for self-signed certs
      rejectUnauthorized: false,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return NextResponse.json(
        { error: `Panel returned status ${response.status}` },
        { status: response.status }
      );
    }

    const data: ClientTrafficResponse = await response.json();

    if (!data.success) {
      return NextResponse.json(
        { error: data.msg || "Failed to fetch traffic" },
        { status: 400 }
      );
    }

    // Format the response
    const traffic = data.obj;

    return NextResponse.json({
      success: true,
      traffic: traffic
        ? {
            enable: traffic.enable,
            email: traffic.email,
            upload: traffic.up,
            download: traffic.down,
            total: traffic.total,
            expiryTime: traffic.expiryTime,
            lastOnline: traffic.lastOnline,
          }
        : null,
    });
  } catch (error) {
    console.error("Get traffic error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
