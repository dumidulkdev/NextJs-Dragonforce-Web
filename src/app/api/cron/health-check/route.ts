import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import {
  getPanelServerStatus,
  panelLogin,
  formatUptime,
  calculatePercentage,
} from "@/lib/panel-api";
import {
  handleServerStatusChange,
  hadPreviouslyOfflineServers,
} from "@/lib/backup-system";
import { handleServerStatusNotifications } from "@/lib/wasender";

// Configuration for auto-cleanup
const EXPIRED_CONFIG_CLEANUP_DAYS = 7; // Remove configs from panel after 7 days of expiry

// Vercel Cron calls this endpoint every minute
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret from header OR query parameter
    const authHeader = request.headers.get("authorization");
    const { searchParams } = new URL(request.url);
    const tokenParam = searchParams.get("token");
    const cronSecret = process.env.CRON_SECRET;

    // Check authorization: header, query param, or Vercel cron header
    const isAuthorized =
      authHeader === `Bearer ${cronSecret}` ||
      tokenParam === cronSecret;

    if (cronSecret && !isAuthorized) {
      console.log("[Cron] Unauthorized cron request");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("[Cron] Starting health check...");
    const supabase = createServerSupabaseClient();

    // Get all servers with panel credentials and monitoring enabled
    const { data: servers, error } = await supabase
      .from("servers")
      .select("*")
      .eq("enable_monitoring", true)
      .not("panel_domain", "is", null)
      .not("panel_username", "is", null);

    if (error) {
      console.error("[Cron] Failed to fetch servers:", error);
      return NextResponse.json({ error: "Failed to fetch servers" }, { status: 500 });
    }

    if (!servers || servers.length === 0) {
      console.log("[Cron] No servers configured for monitoring");
      return NextResponse.json({
        message: "No servers configured for monitoring",
        timestamp: new Date().toISOString(),
      });
    }

    console.log(`[Cron] Checking ${servers.length} servers...`);
    const results = [];

    for (const server of servers) {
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

          console.log(`[Cron] ${server.name}: ${newStatus} (CPU: ${cpuUsage}%, Mem: ${memoryUsage}%)`);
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

          console.log(`[Cron] ${server.name}: OFFLINE - ${statusResult.message}`);
        }
      } catch (err) {
        results.push({
          id: server.id,
          name: server.name,
          isOnline: false,
          error: err instanceof Error ? err.message : "Check failed",
        });

        console.log(`[Cron] ${server.name}: ERROR - ${err instanceof Error ? err.message : "Unknown error"}`);
      }
    }

    // Handle backup system based on server status
    const offlineServers = results.filter(r => !r.isOnline);
    const allServersOnline = offlineServers.length === 0;
    const previouslyHadOffline = await hadPreviouslyOfflineServers();

    console.log(`[Cron] Status: ${offlineServers.length} offline, previouslyHadOffline: ${previouslyHadOffline}`);

    // Trigger backup system if status changed
    if (offlineServers.length > 0 || previouslyHadOffline) {
      await handleServerStatusChange(
        offlineServers.map(s => ({ id: s.id, name: s.name, error: s.error })),
        allServersOnline,
        previouslyHadOffline
      );
    }

    // Send WhatsApp channel notifications for status changes and daily report
    const notificationResult = await handleServerStatusNotifications(results);
    console.log(`[Cron] Notifications: down=${notificationResult.notifiedDown}, up=${notificationResult.notifiedUp}, daily=${notificationResult.dailyReport}`);

    // Auto-cleanup expired configs (run every hour - check if minute is 0)
    const currentMinute = new Date().getMinutes();
    let cleanupResult = { cleaned: 0, failed: 0 };

    if (currentMinute === 0) {
      console.log("[Cron] Running expired config cleanup...");
      cleanupResult = await cleanupExpiredConfigs(supabase, servers);
      console.log(`[Cron] Cleanup complete: ${cleanupResult.cleaned} removed, ${cleanupResult.failed} failed`);
    }

    console.log(`[Cron] Health check complete. ${results.length} servers checked, ${offlineServers.length} offline`);

    return NextResponse.json({
      checked: results.length,
      results,
      offlineCount: offlineServers.length,
      backupSystemActive: offlineServers.length > 0,
      cleanup: cleanupResult,
      notifications: notificationResult,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[Cron] Health check error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * Clean up expired configs from the panel after X days
 */
async function cleanupExpiredConfigs(
  supabase: ReturnType<typeof createServerSupabaseClient>,
  servers: Array<{
    id: string;
    panel_domain: string;
    panel_port: number;
    panel_base_path?: string;
    panel_username: string;
    panel_password: string;
    panel_use_https?: boolean;
  }>
): Promise<{ cleaned: number; failed: number }> {
  let cleaned = 0;
  let failed = 0;

  try {
    // Calculate the cutoff date (X days ago)
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - EXPIRED_CONFIG_CLEANUP_DAYS);

    // Get configs that expired more than X days ago
    const { data: expiredConfigs, error } = await supabase
      .from("configs")
      .select("id, config_name, panel_email, server_id, expires_at, servers!inner(id, panel_domain, panel_port, panel_base_path, panel_username, panel_password, panel_use_https)")
      .lt("expires_at", cutoffDate.toISOString())
      .eq("is_active", true);

    if (error) {
      console.error("[Cleanup] Error fetching expired configs:", error);
      return { cleaned: 0, failed: 0 };
    }

    if (!expiredConfigs || expiredConfigs.length === 0) {
      console.log("[Cleanup] No expired configs to clean up");
      return { cleaned: 0, failed: 0 };
    }

    console.log(`[Cleanup] Found ${expiredConfigs.length} configs expired more than ${EXPIRED_CONFIG_CLEANUP_DAYS} days ago`);

    for (const config of expiredConfigs) {
      try {
        const server = config.servers as unknown as {
          id: string;
          panel_domain: string;
          panel_port: number;
          panel_base_path?: string;
          panel_username: string;
          panel_password: string;
          panel_use_https?: boolean;
        };

        if (!server || !config.panel_email) {
          console.log(`[Cleanup] Skipping config ${config.id} - no server or panel_email`);
          continue;
        }

        // Try to delete from panel
        const deleted = await deleteClientFromPanel(server, config.panel_email);

        if (deleted) {
          // Mark config as inactive in database
          await supabase
            .from("configs")
            .update({ is_active: false })
            .eq("id", config.id);

          console.log(`[Cleanup] Cleaned up config: ${config.config_name}`);
          cleaned++;
        } else {
          // Still mark as inactive even if panel deletion failed
          await supabase
            .from("configs")
            .update({ is_active: false })
            .eq("id", config.id);

          console.log(`[Cleanup] Marked inactive (panel deletion failed): ${config.config_name}`);
          failed++;
        }
      } catch (err) {
        console.error(`[Cleanup] Error cleaning config ${config.id}:`, err);
        failed++;
      }
    }
  } catch (error) {
    console.error("[Cleanup] Cleanup error:", error);
  }

  return { cleaned, failed };
}

/**
 * Delete a client from the 3X-UI panel
 */
async function deleteClientFromPanel(
  server: {
    panel_domain: string;
    panel_port: number;
    panel_base_path?: string;
    panel_username: string;
    panel_password: string;
    panel_use_https?: boolean;
  },
  panelEmail: string
): Promise<boolean> {
  try {
    // Login to panel
    const loginResult = await panelLogin({
      domain: server.panel_domain,
      port: server.panel_port || 2053,
      basePath: server.panel_base_path || "",
      username: server.panel_username,
      password: server.panel_password,
      useHttps: server.panel_use_https ?? true,
    });

    if (!loginResult.success || !loginResult.cookie) {
      console.error(`[Cleanup] Failed to login to panel for ${server.panel_domain}`);
      return false;
    }

    const useHttps = server.panel_use_https !== false;
    const protocol = useHttps ? "https" : "http";
    const basePath = server.panel_base_path || "";
    const baseUrl = `${protocol}://${server.panel_domain}:${server.panel_port}${basePath}`;

    // First, get the inbound list to find the client
    const listUrl = `${baseUrl}/panel/api/inbounds/list`;
    const listResponse = await fetch(listUrl, {
      method: "GET",
      headers: {
        Cookie: loginResult.cookie,
        Accept: "application/json",
      },
    });

    if (!listResponse.ok) {
      console.error(`[Cleanup] Failed to get inbounds list`);
      return false;
    }

    const listData = await listResponse.json();
    if (!listData.success || !listData.obj) {
      return false;
    }

    // Find the client by email across all inbounds
    for (const inbound of listData.obj) {
      try {
        const settings = JSON.parse(inbound.settings || "{}");
        const clients = settings.clients || [];

        const clientIndex = clients.findIndex((c: { email: string }) => c.email === panelEmail);
        if (clientIndex === -1) continue;

        const client = clients[clientIndex];

        // Delete the client
        const deleteUrl = `${baseUrl}/panel/api/inbounds/${inbound.id}/delClient/${client.id}`;
        const deleteResponse = await fetch(deleteUrl, {
          method: "POST",
          headers: {
            Cookie: loginResult.cookie,
            Accept: "application/json",
          },
        });

        if (deleteResponse.ok) {
          const deleteData = await deleteResponse.json();
          if (deleteData.success) {
            console.log(`[Cleanup] Deleted client ${panelEmail} from panel`);
            return true;
          }
        }
      } catch (err) {
        console.error(`[Cleanup] Error parsing inbound settings:`, err);
      }
    }

    console.log(`[Cleanup] Client ${panelEmail} not found in panel (may already be deleted)`);
    return true; // Consider it success if not found
  } catch (error) {
    console.error(`[Cleanup] Error deleting client from panel:`, error);
    return false;
  }
}

// Disable body parsing for this route
export const dynamic = "force-dynamic";
export const maxDuration = 60; // Allow up to 60 seconds for checking all servers
