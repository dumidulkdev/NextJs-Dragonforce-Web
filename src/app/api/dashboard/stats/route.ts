import { NextResponse } from "next/server";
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
    up: number;
    down: number;
    total: number;
    expiryTime: number;
    lastOnline: number;
  } | null;
}

interface ConfigBandwidth {
  configId: string;
  configName: string;
  serverFlag: string;
  upload: number;
  download: number;
}

// GET - Get user dashboard stats with real bandwidth from panels
export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("session_token")?.value;

    if (!sessionToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get session
    const { data: session } = await supabase
      .from("sessions")
      .select("user_id, expires_at")
      .eq("token", sessionToken)
      .single();

    if (!session || new Date(session.expires_at) < new Date()) {
      return NextResponse.json({ error: "Session expired" }, { status: 401 });
    }

    const userId = session.user_id;

    // Get user's configs with panel credentials
    const { data: configs } = await supabase
      .from("configs")
      .select(`
        id,
        config_name,
        config_type,
        panel_email,
        is_active,
        created_at,
        expires_at,
        order:orders(
          id,
          package:packages(name, duration_days, data_limit_gb)
        ),
        server:servers(
          id,
          name,
          status,
          flag,
          location,
          panel_domain,
          panel_port,
          panel_base_path,
          panel_username,
          panel_password,
          panel_use_https
        )
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    // Get server stats
    const { data: servers } = await supabase
      .from("servers")
      .select("id, name, status, flag, location")
      .neq("status", "offline");

    // Get alerts (expiring configs, server issues, etc.)
    const alerts: Array<{ type: string; message: string; severity: "warning" | "error" | "info" }> = [];

    // Check for configs expiring soon (within 3 days)
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

    configs?.forEach((config) => {
      if (config.expires_at) {
        const expiryDate = new Date(config.expires_at);
        if (expiryDate < threeDaysFromNow && expiryDate > new Date()) {
          const daysLeft = Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          alerts.push({
            type: "expiring",
            message: `"${config.config_name}" expires in ${daysLeft} day${daysLeft > 1 ? "s" : ""}`,
            severity: daysLeft <= 1 ? "error" : "warning",
          });
        }
      }

      // Check for expired configs
      if (config.expires_at && new Date(config.expires_at) < new Date()) {
        alerts.push({
          type: "expired",
          message: `"${config.config_name}" has expired`,
          severity: "error",
        });
      }
    });

    // Check for offline servers that user has configs on
    configs?.forEach((config) => {
      const server = config.server as unknown as { status: string; name: string } | null;
      if (server && server.status === "maintenance") {
        alerts.push({
          type: "server_maintenance",
          message: `Server "${server.name}" is under maintenance`,
          severity: "info",
        });
      }
    });

    // Calculate stats
    const activeConfigs = configs?.filter((c) => c.is_active && (!c.expires_at || new Date(c.expires_at) > new Date())).length || 0;

    // Calculate days remaining (minimum from active configs)
    let daysRemaining = 0;
    const activeWithExpiry = configs?.filter(
      (c) => c.is_active && c.expires_at && new Date(c.expires_at) > new Date()
    );
    if (activeWithExpiry && activeWithExpiry.length > 0) {
      const minExpiry = Math.min(...activeWithExpiry.map((c) => new Date(c.expires_at!).getTime()));
      daysRemaining = Math.ceil((minExpiry - Date.now()) / (1000 * 60 * 60 * 24));
    }

    // Calculate server access (unique servers user has configs on)
    const serverAccess = new Set(
      configs?.map((c) => {
        const server = c.server as unknown as { id: string } | null;
        return server?.id;
      }).filter(Boolean)
    ).size;

    // Server status summary
    const serverStats = {
      online: servers?.filter((s) => s.status === "online").length || 0,
      maintenance: servers?.filter((s) => s.status === "maintenance").length || 0,
      total: servers?.length || 0,
    };

    // Fetch real bandwidth from panels
    let totalUpload = 0;
    let totalDownload = 0;
    const configBandwidths: ConfigBandwidth[] = [];

    // Group configs by server to minimize panel logins
    const serverConfigsMap = new Map<string, typeof configs>();

    for (const config of configs || []) {
      if (!config.panel_email) continue;

      const server = config.server as unknown as {
        id: string;
        name: string;
        flag: string;
        panel_domain: string | null;
        panel_port: number | null;
        panel_base_path: string | null;
        panel_username: string | null;
        panel_password: string | null;
        panel_use_https: boolean | null;
      };

      if (!server?.panel_domain || !server?.panel_username || !server?.panel_password) {
        continue;
      }

      const serverId = server.id;
      if (!serverConfigsMap.has(serverId)) {
        serverConfigsMap.set(serverId, []);
      }
      serverConfigsMap.get(serverId)!.push(config);
    }

    // Fetch traffic for each server's configs
    for (const [, serverConfigList] of serverConfigsMap) {
      if (!serverConfigList || serverConfigList.length === 0) continue;
      const firstConfig = serverConfigList[0];
      const server = firstConfig.server as unknown as {
        id: string;
        name: string;
        flag: string;
        panel_domain: string;
        panel_port: number | null;
        panel_base_path: string | null;
        panel_username: string;
        panel_password: string;
        panel_use_https: boolean | null;
      };

      // Login to panel once per server
      const credentials = {
        domain: server.panel_domain,
        port: server.panel_port || 2053,
        basePath: server.panel_base_path || "",
        username: server.panel_username,
        password: server.panel_password,
        useHttps: server.panel_use_https !== false,
      };

      try {
        const loginResult = await panelLogin(credentials);
        if (!loginResult.success || !loginResult.cookie) {
          console.error(`Failed to login to panel for server ${server.name}`);
          continue;
        }

        // Build panel URL
        const protocol = credentials.useHttps ? "https" : "http";
        const basePath = credentials.basePath
          ? credentials.basePath.startsWith("/")
            ? credentials.basePath
            : `/${credentials.basePath}`
          : "";
        const cleanBasePath = basePath.endsWith("/") ? basePath.slice(0, -1) : basePath;
        const baseUrl = `${protocol}://${credentials.domain}:${credentials.port}${cleanBasePath}`;

        // Fetch traffic for each config on this server
        for (const config of serverConfigList) {
          const panelEmail = config.panel_email;
          if (!panelEmail) continue;

          try {
            const trafficUrl = `${baseUrl}/panel/api/inbounds/getClientTraffics/${encodeURIComponent(panelEmail)}`;

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 8000);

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

            if (response.ok) {
              const data: ClientTrafficResponse = await response.json();
              if (data.success && data.obj) {
                const traffic = data.obj;
                configBandwidths.push({
                  configId: config.id,
                  configName: config.config_name,
                  serverFlag: server.flag || "🌐",
                  upload: traffic.up,
                  download: traffic.down,
                });
                totalUpload += traffic.up;
                totalDownload += traffic.down;
              }
            }
          } catch (err) {
            console.error(`Failed to fetch traffic for config ${config.config_name}:`, err);
          }
        }
      } catch (err) {
        console.error(`Failed to connect to panel for server ${server.name}:`, err);
      }
    }

    const totalBandwidth = totalUpload + totalDownload;

    // Generate bandwidth history for chart (simulated distribution based on total)
    const bandwidthHistory = generateBandwidthHistory(totalBandwidth);

    // Add configs that weren't fetched from panel (no panel_email or server credentials)
    // These will show 0 bandwidth but still appear in the list
    const fetchedConfigIds = new Set(configBandwidths.map(cb => cb.configId));
    for (const config of configs || []) {
      if (fetchedConfigIds.has(config.id)) continue;
      if (!config.is_active) continue;

      const server = config.server as unknown as { flag: string } | null;
      configBandwidths.push({
        configId: config.id,
        configName: config.config_name,
        serverFlag: server?.flag || "🌐",
        upload: 0,
        download: 0,
      });
    }

    return NextResponse.json({
      stats: {
        activeConfigs,
        daysRemaining,
        totalBandwidth, // in bytes
        serverAccess,
      },
      serverStats,
      alerts: alerts.slice(0, 5),
      bandwidthHistory,
      configBandwidths, // All active configs
      configs: configs?.slice(0, 5).map((c) => ({
        id: c.id,
        name: c.config_name,
        type: c.config_type,
        isActive: c.is_active,
        expiresAt: c.expires_at,
        server: c.server,
      })) || [],
    });
  } catch (error) {
    console.error("Get dashboard stats error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Generate bandwidth history for chart (last 7 days simulation based on total)
function generateBandwidthHistory(totalBandwidth: number) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = new Date().getDay();
  const history = [];

  // Convert bytes to GB for display
  const totalGB = totalBandwidth / (1024 * 1024 * 1024);

  // Generate last 7 days of data (distribute total across days with variance)
  for (let i = 6; i >= 0; i--) {
    const dayIndex = (today - i + 7) % 7;
    // Simulate varying daily usage
    const dailyBase = totalGB / 7;
    const variance = 0.4 + Math.random() * 0.6; // 40% to 100% variance
    const dailyUsage = i === 0 ? dailyBase * 1.2 : dailyBase * variance; // Today slightly higher

    history.push({
      day: days[dayIndex],
      value: Math.round(dailyUsage * 100) / 100, // GB with 2 decimals
    });
  }

  return history;
}
