/**
 * Backup System - Manages backup server clients and notifications
 *
 * When main servers go down:
 * 1. Enable backup clients in backup panel
 * 2. Show backup configs to users
 * 3. Send SMS notification
 *
 * When all servers are back up:
 * 1. Disable backup clients
 * 2. Hide backup configs from users
 */

import { createServerSupabaseClient } from "@/lib/supabase";

// Types for dynamic configuration
interface BackupPanelConfig {
  domain: string;
  port: number;
  basePath: string;
  username: string;
  password: string;
  useHttps: boolean;
}

interface ClientUuidConfig {
  uuid: string;
  name: string;
  enabled: boolean;
}

interface NotificationsConfig {
  adminPhone: string;
  enableSms: boolean;
}

interface BackupServerConfig {
  panel: BackupPanelConfig;
  clientUuids: ClientUuidConfig[];
  notifications: NotificationsConfig;
}

// Fallback defaults (used if no config in database)
const DEFAULT_CONFIG: BackupServerConfig = {
  panel: {
    domain: "onlyforbackup.dragonforce.cfd",
    port: 2222,
    basePath: "/el3pax8TUEHhnGnkrY",
    username: "dumi",
    password: "dumi",
    useHttps: true,
  },
  clientUuids: [
    { uuid: "9f14c633-caab-4883-9960-6ccad30d7424", name: "dialog_router", enabled: true },
    { uuid: "6fe4dfa8-a3e2-452e-8e8b-57db29f7ef19", name: "dialog_tiktok", enabled: true },
    { uuid: "78a1555f-adb6-4373-8efa-c26672b50762", name: "airtel_tiktok", enabled: true },
    { uuid: "ba0aa4f2-7ced-48a0-ba90-a0d04f61281e", name: "airtel_zoom", enabled: true },
    { uuid: "f5ea30c0-bea6-4a20-b2aa-9b2ec0a64992", name: "hutch_zoom", enabled: true },
    { uuid: "1d70d9a3-b80e-4af2-9d0b-25094c9bec30", name: "mobitel", enabled: true },
    { uuid: "4888241a-d0d5-4d57-870b-aa0782fe3df8", name: "slt_zoom", enabled: true },
    { uuid: "8ea84ef8-57c2-4d83-b9ce-6545d1c0786f", name: "slt_netflix", enabled: true },
  ],
  notifications: {
    adminPhone: "94767722791",
    enableSms: true,
  },
};

/**
 * Get backup server configuration from database
 */
async function getBackupServerConfig(): Promise<BackupServerConfig> {
  try {
    const supabase = createServerSupabaseClient();
    const { data } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "backup_server_config")
      .single();

    if (data?.value) {
      return data.value as BackupServerConfig;
    }
  } catch (error) {
    console.error("[Backup] Failed to get config from database, using defaults:", error);
  }
  return DEFAULT_CONFIG;
}

interface BackupPanelSession {
  cookie: string;
}

interface InboundClient {
  id: string;
  email: string;
  enable: boolean;
  flow?: string;
  limitIp?: number;
  totalGB?: number;
  expiryTime?: number;
  tgId?: string;
  subId?: string;
  reset?: number;
}

interface Inbound {
  id: number;
  settings: string;
  // other fields...
}

/**
 * Build base URL for backup panel
 */
function buildBackupPanelUrl(config: BackupPanelConfig): string {
  const protocol = config.useHttps ? "https" : "http";
  return `${protocol}://${config.domain}:${config.port}${config.basePath}`;
}

/**
 * Login to backup panel and get session cookie
 */
async function loginToBackupPanel(config: BackupPanelConfig): Promise<BackupPanelSession | null> {
  try {
    const baseUrl = buildBackupPanelUrl(config);
    const loginUrl = `${baseUrl}/login`;

    console.log(`[Backup] Logging in to: ${loginUrl}`);

    const response = await fetch(loginUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        username: config.username,
        password: config.password,
      }).toString(),
    });

    // Collect set-cookie headers without logging sensitive values
    const allCookies: string[] = [];
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() === 'set-cookie') {
        allCookies.push(value);
      }
    });

    console.log(`[Backup] Login response status: ${response.status}, cookies received=${allCookies.length}`);

    // Try to extract 3x-ui cookie
    let sessionCookie: string | null = null;
    for (const cookie of allCookies) {
      const match = cookie.match(/3x-ui=([^;]+)/);
      if (match) {
        sessionCookie = `3x-ui=${match[1]}`;
        break;
      }
    }

    // Also try the standard header
    const setCookieHeader = response.headers.get("set-cookie");
    if (!sessionCookie && setCookieHeader) {
      const match = setCookieHeader.match(/3x-ui=([^;]+)/);
      if (match) {
        sessionCookie = `3x-ui=${match[1]}`;
      }
    }

    if (sessionCookie) {
      console.log(`[Backup] Got session cookie (redacted)`);

      // Verify login was successful
      try {
        const data = await response.json();
        console.log(`[Backup] Login response:`, data);
        if (data.success) {
          return { cookie: sessionCookie };
        }
      } catch {
        // Response already consumed or not JSON - assume login succeeded if we got a cookie
        return { cookie: sessionCookie };
      }
    }

    // Try to get error from response
    try {
      const data = await response.json();
      console.error("[Backup] Login failed:", data);
    } catch {
      console.error("[Backup] Login failed - no valid session cookie and no JSON response");
    }

    return null;
  } catch (error) {
    console.error("[Backup] Login error:", error);
    return null;
  }
}

/**
 * Get all inbounds from backup panel
 */
async function getInbounds(session: BackupPanelSession, config: BackupPanelConfig): Promise<Inbound[]> {
  try {
    const baseUrl = buildBackupPanelUrl(config);
    const url = `${baseUrl}/panel/api/inbounds/list`;

    console.log(`[Backup] Fetching inbounds from: ${url}`);

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "Cookie": session.cookie,
      },
    });

    if (!response.ok) {
      console.error(`[Backup] Failed to get inbounds: ${response.status}`);
      return [];
    }

    const data = await response.json();
    console.log(`[Backup] Inbounds response success: ${data.success}, count: ${data.obj?.length || 0}`);

    if (data.success && Array.isArray(data.obj)) {
      return data.obj;
    }

    return [];
  } catch (error) {
    console.error("[Backup] Get inbounds error:", error);
    return [];
  }
}

/**
 * Find client in inbounds and get its inbound ID
 */
function findClientInbound(inbounds: Inbound[], clientUuid: string): { inboundId: number; client: InboundClient } | null {
  for (const inbound of inbounds) {
    try {
      const settings = JSON.parse(inbound.settings);
      const clients = settings.clients || [];

      for (const client of clients) {
        if (client.id === clientUuid) {
          return { inboundId: inbound.id, client };
        }
      }
    } catch {
      // Invalid settings JSON
    }
  }
  return null;
}

/**
 * Update a single client's enable status in backup panel
 */
async function updateBackupClient(
  session: BackupPanelSession,
  config: BackupPanelConfig,
  inboundId: number,
  client: InboundClient,
  enable: boolean
): Promise<boolean> {
  try {
    const baseUrl = buildBackupPanelUrl(config);
    const updateUrl = `${baseUrl}/panel/api/inbounds/updateClient/${client.id}`;

    // Update the enable field - only send id, email, enable (minimal fields)
    const updatedClient = {
      id: client.id,
      email: client.email,
      enable: enable,
    };

    const payload = {
      id: inboundId,
      settings: JSON.stringify({ clients: [updatedClient] }),
    };

    console.log(`[Backup] Updating client ${client.email} (${client.id.substring(0, 8)}...) to enable=${enable}`);
    console.log(`[Backup] Update URL: ${updateUrl}`);
    console.log(`[Backup] Payload: ${JSON.stringify(payload)}`);

    const response = await fetch(updateUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Cookie": session.cookie,
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    console.log(`[Backup] Update response status: ${response.status}, body: ${responseText}`);

    if (!response.ok) {
      console.error(`[Backup] Update failed for ${client.id}: HTTP ${response.status}`);
      return false;
    }

    try {
      const data = JSON.parse(responseText);
      console.log(`[Backup] Update response for ${client.email}: success=${data.success}, msg=${data.msg}`);
      return data.success === true;
    } catch {
      console.error(`[Backup] Failed to parse response as JSON for ${client.id}`);
      return false;
    }
  } catch (error) {
    console.error(`[Backup] Error updating client ${client.id}:`, error);
    return false;
  }
}

/**
 * Enable all backup clients
 */
export async function enableBackupClients(): Promise<{ success: boolean; enabled: number; failed: number; details: string[] }> {
  console.log("[Backup] Starting enableBackupClients...");

  // Get dynamic config from database
  const serverConfig = await getBackupServerConfig();
  const { panel, clientUuids } = serverConfig;

  // Filter only enabled UUIDs
  const activeUuids = clientUuids.filter(c => c.enabled);

  if (activeUuids.length === 0) {
    console.warn("[Backup] No client UUIDs configured");
    return { success: false, enabled: 0, failed: 0, details: ["No client UUIDs configured"] };
  }

  const session = await loginToBackupPanel(panel);
  if (!session) {
    console.error("[Backup] Failed to login to backup panel");
    return { success: false, enabled: 0, failed: activeUuids.length, details: ["Login failed"] };
  }

  // Get all inbounds to find clients
  const inbounds = await getInbounds(session, panel);
  if (inbounds.length === 0) {
    console.error("[Backup] No inbounds found");
    return { success: false, enabled: 0, failed: activeUuids.length, details: ["No inbounds found"] };
  }

  console.log(`[Backup] Found ${inbounds.length} inbounds, searching for ${activeUuids.length} clients...`);

  let enabled = 0;
  let failed = 0;
  const details: string[] = [];

  for (const client of activeUuids) {
    const found = findClientInbound(inbounds, client.uuid);

    if (!found) {
      console.warn(`[Backup] Client ${client.name} (${client.uuid.substring(0, 8)}...) not found in any inbound`);
      details.push(`Not found: ${client.name}`);
      failed++;
      continue;
    }

    const success = await updateBackupClient(session, panel, found.inboundId, found.client, true);
    if (success) {
      enabled++;
      details.push(`Enabled: ${client.name}`);
    } else {
      failed++;
      details.push(`Failed: ${client.name}`);
    }

    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  console.log(`[Backup] Enable complete: ${enabled} enabled, ${failed} failed`);
  return { success: failed === 0, enabled, failed, details };
}

/**
 * Disable all backup clients
 */
export async function disableBackupClients(): Promise<{ success: boolean; disabled: number; failed: number; details: string[] }> {
  console.log("[Backup] Starting disableBackupClients...");

  // Get dynamic config from database
  const serverConfig = await getBackupServerConfig();
  const { panel, clientUuids } = serverConfig;

  // Filter only enabled UUIDs
  const activeUuids = clientUuids.filter(c => c.enabled);

  if (activeUuids.length === 0) {
    console.warn("[Backup] No client UUIDs configured");
    return { success: false, disabled: 0, failed: 0, details: ["No client UUIDs configured"] };
  }

  const session = await loginToBackupPanel(panel);
  if (!session) {
    console.error("[Backup] Failed to login to backup panel");
    return { success: false, disabled: 0, failed: activeUuids.length, details: ["Login failed"] };
  }

  // Get all inbounds to find clients
  const inbounds = await getInbounds(session, panel);
  if (inbounds.length === 0) {
    console.error("[Backup] No inbounds found");
    return { success: false, disabled: 0, failed: activeUuids.length, details: ["No inbounds found"] };
  }

  console.log(`[Backup] Found ${inbounds.length} inbounds, searching for ${activeUuids.length} clients...`);

  let disabled = 0;
  let failed = 0;
  const details: string[] = [];

  for (const client of activeUuids) {
    const found = findClientInbound(inbounds, client.uuid);

    if (!found) {
      console.warn(`[Backup] Client ${client.name} (${client.uuid.substring(0, 8)}...) not found in any inbound`);
      details.push(`Not found: ${client.name}`);
      failed++;
      continue;
    }

    const success = await updateBackupClient(session, panel, found.inboundId, found.client, false);
    if (success) {
      disabled++;
      details.push(`Disabled: ${client.name}`);
    } else {
      failed++;
      details.push(`Failed: ${client.name}`);
    }

    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  console.log(`[Backup] Disable complete: ${disabled} disabled, ${failed} failed`);
  return { success: failed === 0, disabled, failed, details };
}

/**
 * Send SMS notification about server status
 */
export async function sendServerStatusSMS(
  serverName: string,
  isDown: boolean,
  details?: string
): Promise<boolean> {
  try {
    // Get dynamic config for admin phone
    const serverConfig = await getBackupServerConfig();
    const { notifications } = serverConfig;

    if (!notifications.enableSms) {
      console.log("[Backup] SMS notifications disabled in config");
      return false;
    }

    if (!notifications.adminPhone) {
      console.warn("[Backup] Admin phone number not configured");
      return false;
    }

    const apiKey = process.env.TEXTLK_API_KEY;
    const senderId = process.env.TEXTLK_SENDER_ID;

    if (!apiKey || !senderId) {
      console.error("Text.lk credentials not configured");
      return false;
    }

    const status = isDown ? "🔴 DOWN" : "🟢 UP";
    const message = isDown
      ? `⚠️ DragonForce Alert\n\nServer: ${serverName}\nStatus: ${status}\n${details ? `Details: ${details}\n` : ""}\nBackup system activated automatically.`
      : `✅ DragonForce Alert\n\nServer: ${serverName}\nStatus: ${status}\n\nAll servers are back online. Backup system deactivated.`;

    const response = await fetch("https://app.text.lk/api/v3/sms/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        recipient: notifications.adminPhone,
        sender_id: senderId,
        message: message,
      }),
    });

    if (response.ok) {
      console.log(`SMS sent to ${notifications.adminPhone}: Server ${serverName} is ${isDown ? "down" : "up"}`);
      return true;
    }

    console.error("Failed to send SMS:", response.status);
    return false;
  } catch (error) {
    console.error("SMS send error:", error);
    return false;
  }
}

// Grace window to suppress noisy SMS on short outages
const OUTAGE_GRACE_MINUTES = Number(process.env.OUTAGE_GRACE_MINUTES || 3);
const OUTAGE_GRACE_PERIOD_MS = Math.max(1, OUTAGE_GRACE_MINUTES) * 60 * 1000;

// Track SMS notifications to avoid spamming for short blips
const smsOfflineStartTimes = new Map<string, number>();
const smsNotifiedServerIds = new Set<string>();

/**
 * Update backup configs visibility in database
 */
export async function updateBackupConfigsVisibility(
  enabled: boolean,
  reason: string
): Promise<boolean> {
  try {
    const supabase = createServerSupabaseClient();

    await supabase
      .from("app_settings")
      .upsert({
        key: "backup_configs_status",
        value: {
          enabled,
          reason,
          autoTriggered: true,
          updatedAt: new Date().toISOString(),
        },
        updated_at: new Date().toISOString(),
      });

    return true;
  } catch (error) {
    console.error("Failed to update backup configs visibility:", error);
    return false;
  }
}

/**
 * Get current backup system status
 */
export async function getBackupSystemStatus(): Promise<{
  isActive: boolean;
  reason: string;
  updatedAt: string | null;
}> {
  try {
    const supabase = createServerSupabaseClient();

    const { data } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "backup_configs_status")
      .single();

    if (data?.value) {
      return {
        isActive: data.value.enabled ?? false,
        reason: data.value.reason ?? "",
        updatedAt: data.value.updatedAt ?? null,
      };
    }

    return {
      isActive: false,
      reason: "System initialized",
      updatedAt: null,
    };
  } catch {
    return {
      isActive: false,
      reason: "Unable to fetch status",
      updatedAt: null,
    };
  }
}

/**
 * Handle server status change - main entry point
 * Called when health check detects server changes
 */
export async function handleServerStatusChange(
  offlineServers: Array<{ id: string; name: string; error?: string }>,
  allServersOnline: boolean,
  previouslyHadOfflineServers: boolean
): Promise<void> {
  try {
    const now = Date.now();

    // Track outage start time per server for SMS grace handling
    for (const server of offlineServers) {
      if (!smsOfflineStartTimes.has(server.id)) {
        smsOfflineStartTimes.set(server.id, now);
      }
    }

    // Clear timers for servers back online
    if (allServersOnline) {
      smsOfflineStartTimes.clear();
    } else {
      const onlineIds = new Set(offlineServers.map((s) => s.id));
      for (const key of Array.from(smsOfflineStartTimes.keys())) {
        if (!onlineIds.has(key)) {
          smsOfflineStartTimes.delete(key);
        }
      }
    }

    // Server went down (wasn't down before, now has offline servers)
    if (offlineServers.length > 0 && !previouslyHadOfflineServers) {
      console.log("🔴 Server(s) went down, activating backup system...");

      // 1. Enable backup clients
      const enableResult = await enableBackupClients();
      console.log(`Backup clients enabled: ${enableResult.enabled}/${enableResult.enabled + enableResult.failed}`);

      // 2. Update backup configs visibility
      const serverNames = offlineServers.map(s => s.name).join(", ");
      await updateBackupConfigsVisibility(
        true,
        `Server(s) offline: ${serverNames}`
      );

      // 3. Send SMS notifications for each offline server
      for (const server of offlineServers) {
        const startedAt = smsOfflineStartTimes.get(server.id) ?? now;
        if (now - startedAt < OUTAGE_GRACE_PERIOD_MS) {
          console.log(`[Backup][SMS] Skipping SMS for ${server.name} (within grace window)`);
          continue;
        }
        const sent = await sendServerStatusSMS(server.name, true, server.error);
        if (sent) {
          smsNotifiedServerIds.add(server.id);
        }
      }
    }

    // Send deferred SMS for ongoing outages that have exceeded grace (covers long outages after initial check)
    if (offlineServers.length > 0) {
      for (const server of offlineServers) {
        if (smsNotifiedServerIds.has(server.id)) continue;
        const startedAt = smsOfflineStartTimes.get(server.id) ?? now;
        if (now - startedAt < OUTAGE_GRACE_PERIOD_MS) continue;
        const sent = await sendServerStatusSMS(server.name, true, server.error);
        if (sent) {
          smsNotifiedServerIds.add(server.id);
        }
      }
    }

    // All servers came back online
    if (allServersOnline && previouslyHadOfflineServers) {
      console.log("🟢 All servers back online, deactivating backup system...");

      // 1. Disable backup clients
      const disableResult = await disableBackupClients();
      console.log(`Backup clients disabled: ${disableResult.disabled}/${disableResult.disabled + disableResult.failed}`);

      // 2. Update backup configs visibility
      await updateBackupConfigsVisibility(
        false,
        "All servers are online"
      );

      // 3. Send SMS notification only if we actually sent a down alert
      if (smsNotifiedServerIds.size > 0) {
        await sendServerStatusSMS("All Servers", false);
      } else {
        console.log("[Backup][SMS] Skipping recovery SMS (no down SMS sent)");
      }

      // Reset notification trackers
      smsNotifiedServerIds.clear();
      smsOfflineStartTimes.clear();
    }
  } catch (error) {
    console.error("Error handling server status change:", error);
  }
}

/**
 * Check if there were previously offline servers
 */
export async function hadPreviouslyOfflineServers(): Promise<boolean> {
  try {
    const status = await getBackupSystemStatus();
    return status.isActive;
  } catch {
    return false;
  }
}
