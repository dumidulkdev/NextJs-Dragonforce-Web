import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";
import {
  panelLogin,
  getPanelServerStatus,
  formatUptime,
  calculatePercentage,
} from "@/lib/panel-api";
import {
  handleServerStatusChange,
  hadPreviouslyOfflineServers,
} from "@/lib/backup-system";

// POST - Test panel connection or check single server health
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { action, serverId, credentials } = body;

    // Test panel connection without saving
    if (action === "test") {
      if (!credentials?.domain || !credentials?.username || !credentials?.password) {
        return NextResponse.json(
          { error: "Domain, username and password are required" },
          { status: 400 }
        );
      }

      const loginResult = await panelLogin({
        domain: credentials.domain,
        port: credentials.port || 2053,
        basePath: credentials.basePath || "",
        username: credentials.username,
        password: credentials.password,
        useHttps: credentials.useHttps ?? true,
      });

      if (loginResult.success) {
        // Also try to get server status to fully verify
        const statusResult = await getPanelServerStatus({
          domain: credentials.domain,
          port: credentials.port || 2053,
          basePath: credentials.basePath || "",
          username: credentials.username,
          password: credentials.password,
          useHttps: credentials.useHttps ?? true,
        });

        if (statusResult.success && statusResult.status) {
          return NextResponse.json({
            success: true,
            message: "Panel connection successful",
            serverInfo: {
              cpu: statusResult.status.cpu,
              cpuCores: statusResult.status.cpuCores,
              memoryUsed: statusResult.status.mem.current,
              memoryTotal: statusResult.status.mem.total,
              xrayState: statusResult.status.xray.state,
              xrayVersion: statusResult.status.xray.version,
              publicIP: statusResult.status.publicIP,
            },
          });
        }
      }

      return NextResponse.json({
        success: loginResult.success,
        message: loginResult.message,
      });
    }

    // Check health of existing server
    if (action === "check" && serverId) {
      const supabase = createServerSupabaseClient();

      const { data: server, error } = await supabase
        .from("servers")
        .select("*")
        .eq("id", serverId)
        .single();

      if (error || !server) {
        return NextResponse.json({ error: "Server not found" }, { status: 404 });
      }

      if (!server.panel_domain || !server.panel_username || !server.panel_password) {
        return NextResponse.json(
          { error: "Panel credentials not configured" },
          { status: 400 }
        );
      }

      const statusResult = await getPanelServerStatus({
        domain: server.panel_domain,
        port: server.panel_port || 2053,
        basePath: server.panel_base_path || "",
        username: server.panel_username,
        password: server.panel_password,
        useHttps: server.panel_use_https ?? true,
      });

      if (statusResult.success && statusResult.status) {
        const status = statusResult.status;
        const cpuUsage = status.cpu;
        const memoryUsage = calculatePercentage(status.mem.current, status.mem.total);
        const diskUsage = calculatePercentage(status.disk.current, status.disk.total);
        const uptime = formatUptime(status.uptime);
        const loadAverage = Math.round((cpuUsage * 0.5 + memoryUsage * 0.5));

        // Determine server status based on xray state
        let newStatus = "online";
        if (status.xray.state !== "running") {
          newStatus = "offline";
        } else if (server.status === "maintenance") {
          newStatus = "maintenance";
        }

        // Update server in database
        await supabase
          .from("servers")
          .update({
            status: newStatus,
            load_percentage: loadAverage,
            health_status: {
              cpuUsage,
              memoryUsage,
              diskUsage,
              uptime,
              isOnline: status.xray.state === "running",
              xrayState: status.xray.state,
              xrayVersion: status.xray.version,
              tcpConnections: status.tcpCount,
              udpConnections: status.udpCount,
              publicIP: status.publicIP,
              netIO: status.netIO,
              netTraffic: status.netTraffic,
            },
            last_health_check: new Date().toISOString(),
          })
          .eq("id", serverId);

        return NextResponse.json({
          success: true,
          isOnline: status.xray.state === "running",
          cpuUsage,
          memoryUsage,
          diskUsage,
          uptime,
          loadAverage,
          xrayState: status.xray.state,
          xrayVersion: status.xray.version,
          status: newStatus,
        });
      }

      // Connection failed - mark as offline
      await supabase
        .from("servers")
        .update({
          status: "offline",
          health_status: {
            isOnline: false,
            error: statusResult.message,
          },
          last_health_check: new Date().toISOString(),
        })
        .eq("id", serverId);

      return NextResponse.json({
        success: false,
        isOnline: false,
        message: statusResult.message,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Health check error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// GET - Check health of all monitored servers
export async function GET(request: NextRequest) {
  try {
    // Check for cron secret or admin auth
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
      // Authorized via cron secret
    } else {
      const admin = await getAdminUser();
      if (!admin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const supabase = createServerSupabaseClient();

    // Get all servers with panel credentials and monitoring enabled
    const { data: servers, error } = await supabase
      .from("servers")
      .select("*")
      .eq("enable_monitoring", true)
      .not("panel_domain", "is", null)
      .not("panel_username", "is", null);

    if (error) {
      return NextResponse.json({ error: "Failed to fetch servers" }, { status: 500 });
    }

    const results = [];

    for (const server of servers || []) {
      try {
        const statusResult = await getPanelServerStatus({
          domain: server.panel_domain,
          port: server.panel_port || 2053,
          basePath: server.panel_base_path || "",
          username: server.panel_username,
          password: server.panel_password,
          useHttps: server.panel_use_https ?? true,
        });

        if (statusResult.success && statusResult.status) {
          const status = statusResult.status;
          const cpuUsage = status.cpu;
          const memoryUsage = calculatePercentage(status.mem.current, status.mem.total);
          const diskUsage = calculatePercentage(status.disk.current, status.disk.total);
          const uptime = formatUptime(status.uptime);
          const loadAverage = Math.round((cpuUsage * 0.5 + memoryUsage * 0.5));

          let newStatus = "online";
          if (status.xray.state !== "running") {
            newStatus = "offline";
          } else if (server.status === "maintenance") {
            newStatus = "maintenance";
          }

          await supabase
            .from("servers")
            .update({
              status: newStatus,
              load_percentage: loadAverage,
              health_status: {
                cpuUsage,
                memoryUsage,
                diskUsage,
                uptime,
                isOnline: status.xray.state === "running",
                xrayState: status.xray.state,
                xrayVersion: status.xray.version,
                tcpConnections: status.tcpCount,
                udpConnections: status.udpCount,
                publicIP: status.publicIP,
                netIO: status.netIO,
                netTraffic: status.netTraffic,
              },
              last_health_check: new Date().toISOString(),
            })
            .eq("id", server.id);

          results.push({
            id: server.id,
            name: server.name,
            isOnline: status.xray.state === "running",
            cpuUsage,
            memoryUsage,
            status: newStatus,
          });
        } else {
          // Mark as offline
          await supabase
            .from("servers")
            .update({
              status: "offline",
              health_status: {
                isOnline: false,
                error: statusResult.message,
              },
              last_health_check: new Date().toISOString(),
            })
            .eq("id", server.id);

          results.push({
            id: server.id,
            name: server.name,
            isOnline: false,
            error: statusResult.message,
          });
        }
      } catch (err) {
        results.push({
          id: server.id,
          name: server.name,
          isOnline: false,
          error: err instanceof Error ? err.message : "Check failed",
        });
      }
    }

    // Handle backup system based on server status
    const offlineServers = results.filter(r => !r.isOnline);
    const allServersOnline = offlineServers.length === 0;
    const previouslyHadOffline = await hadPreviouslyOfflineServers();

    // Trigger backup system if status changed
    await handleServerStatusChange(
      offlineServers.map(s => ({ id: s.id, name: s.name, error: s.error })),
      allServersOnline,
      previouslyHadOffline
    );

    return NextResponse.json({
      checked: results.length,
      results,
      offlineCount: offlineServers.length,
      backupSystemActive: offlineServers.length > 0,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Health check error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
