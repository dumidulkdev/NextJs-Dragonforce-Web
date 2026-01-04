/**
 * WaSender WhatsApp Channel Notification System
 * Sends styled messages to WhatsApp channel for server status updates
 */

const WASENDER_API_URL = "https://www.wasenderapi.com/api/send-message";
const WHATSAPP_CHANNEL_ID = "120363297655702871@newsletter";
const OFFER_CHANNEL_ID = process.env.WASENDER_OFFER_CHANNEL_ID || "120363405415785632@newsletter"; // test channel default
const WEBSITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://dragonforce-website-bmyus.ondigitalocean.app";
const OFFER_WEBSITE_URL = process.env.NEXT_PUBLIC_OFFER_SITE_URL || "https://dragonx.cfd/";
const OUTAGE_GRACE_MINUTES = Number(process.env.OUTAGE_GRACE_MINUTES || 3); // suppress alerts for short blips
const OUTAGE_GRACE_PERIOD_MS = Math.max(1, OUTAGE_GRACE_MINUTES) * 60 * 1000;

interface ServerStatus {
  id: string;
  name: string;
  isOnline: boolean;
  cpuUsage?: number;
  memoryUsage?: number;
  error?: string;
}

interface DowntimeRecord {
  serverId: string;
  serverName: string;
  downSince: Date;
}

// In-memory store for downtime tracking (will reset on server restart)
// In production, you might want to use database for persistence
let downtimeRecords: DowntimeRecord[] = [];
const offlineStartTimes = new Map<string, number>();
const notifiedOfflineServerIds = new Set<string>();

/**
 * Send message to WhatsApp channel via WaSender API
 */
async function sendWhatsAppChannelMessage(message: string): Promise<boolean> {
  const apiKey = process.env.WASENDER_API_KEY;
  const debug = process.env.WASENDER_DEBUG === "true";

  if (!apiKey) {
    console.log("[WaSender] API key not configured, skipping notification");
    return false;
  }

  try {
    const response = await fetch(WASENDER_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        to: WHATSAPP_CHANNEL_ID,
        type: "text",
        text: message,
      }),
    });

    const responseData = await response.json();

    if (debug) {
      console.log("[WaSender][debug] status=", response.status, "body=", responseData, "channel=", WHATSAPP_CHANNEL_ID);
    }

    if (!response.ok || !responseData.success) {
      console.error("[WaSender] Failed to send message:", JSON.stringify(responseData));
      return false;
    }

    console.log("[WaSender] Message sent successfully:", responseData.data?.msgId);
    return true;
  } catch (error) {
    console.error("[WaSender] Error sending message:", error);
    return false;
  }
}

/**
 * Send offer/promo announcement to configured WhatsApp channel
 */
export async function sendOfferAnnouncement(offer: {
  title: string;
  description?: string | null;
  discount_percentage?: number | null;
  promo_code?: string | null;
  valid_from?: string | null;
  valid_till?: string | null;
  click_url?: string | null;
}): Promise<boolean> {
  const apiKey = process.env.WASENDER_API_KEY;
  const debug = process.env.WASENDER_DEBUG === "true";
  const channel = OFFER_CHANNEL_ID || WHATSAPP_CHANNEL_ID;

  if (!apiKey) {
    console.log("[WaSender] API key not configured, skipping offer announcement");
    return false;
  }

  const formatDate = (value?: string | null) => {
    if (!value) return "N/A";
    try {
      return new Date(value).toLocaleString("en-US", {
        timeZone: "Asia/Colombo",
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return value;
    }
  };

  const lines: string[] = [
    "🔥 *New Offer Dropped!*",
    "━━━━━━━━━━━━━━━━━━━━━",
    `🏷️ *${offer.title}*`,
  ];

  if (offer.description) {
    lines.push(`💬 ${offer.description}`);
  }

  if (offer.discount_percentage) {
    lines.push(`💸 Discount: *${offer.discount_percentage}%*`);
  }

  if (offer.promo_code) {
    lines.push(`🎟️ Promo Code: *${offer.promo_code}*`);
  }

  lines.push(`⏰ Valid From: ${formatDate(offer.valid_from)}`);
  lines.push(`⌛ Valid Till: ${formatDate(offer.valid_till)}`);

  const deepLink = offer.click_url || OFFER_WEBSITE_URL;
  lines.push("",
    "🔗 Grab it now:",
    deepLink.startsWith("http") ? deepLink : `${OFFER_WEBSITE_URL}`
  );

  lines.push("━━━━━━━━━━━━━━━━━━━━━", "🤖 _Automated update_");

  const message = lines.join("\n");

  try {
    const response = await fetch(WASENDER_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        to: channel,
        type: "text",
        text: message,
      }),
    });

    const responseData = await response.json();

    if (debug) {
      console.log("[WaSender][debug] status=", response.status, "body=", responseData, "channel=", channel);
    }

    if (!response.ok || !responseData.success) {
      console.error("[WaSender] Offer message failed:", JSON.stringify(responseData));
      return false;
    }

    console.log("[WaSender] Offer announcement sent:", responseData.data?.msgId);
    return true;
  } catch (error) {
    console.error("[WaSender] Offer announcement error:", error);
    return false;
  }
}

/**
 * Format duration from milliseconds to readable string
 */
function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

/**
 * Send notification when servers go offline
 */
export async function notifyServersDown(offlineServers: ServerStatus[]): Promise<void> {
  if (offlineServers.length === 0) return;

  const now = new Date();

  // Track downtime for new offline servers
  for (const server of offlineServers) {
    const existing = downtimeRecords.find(r => r.serverId === server.id);
    if (!existing) {
      downtimeRecords.push({
        serverId: server.id,
        serverName: server.name,
        downSince: now,
      });
    }
  }

  // Send a dedicated message per server to avoid long combined alerts
    for (const server of offlineServers) {
     const message = `
  🚨 *SERVER ALERT - DOWN* 🚨
  ━━━━━━━━━━━━━━━━━━━━━

  ⚠️ *Affected Server:*
    ❌ *${server.name}*

  📍 *What to do:*
    1️⃣ Visit our website
    2️⃣ Go to Dashboard → Backup Configs
    3️⃣ Download backup server configs

  🔗 Dashboard: https://dragonx.cfd/dashboard

  ⏱️ *Maximum Expected Downtime:*
    \`15 minutes\`

  💡 *Tip:* Keep backup configs saved for quick switching during outages.

  ━━━━━━━━━━━━━━━━━━━━━
  🤖 _This is an automated message_
  ⏰ ${now.toLocaleString("en-US", { timeZone: "Asia/Colombo" })}
  `.trim();

     await sendWhatsAppChannelMessage(message);
    }
}

/**
 * Send notification when servers come back online
 */
export async function notifyServersUp(recoveredServers: ServerStatus[]): Promise<void> {
  if (recoveredServers.length === 0) return;

  const now = new Date();

  // Calculate actual downtime for recovered servers
  const downtimeInfo: string[] = [];

  for (const server of recoveredServers) {
    const record = downtimeRecords.find(r => r.serverId === server.id);
    if (record) {
      const downtime = now.getTime() - record.downSince.getTime();
      downtimeInfo.push(`   ✅ *${server.name}* - Down for \`${formatDuration(downtime)}\``);
      // Remove from downtime records
      downtimeRecords = downtimeRecords.filter(r => r.serverId !== server.id);
    } else {
      downtimeInfo.push(`   ✅ *${server.name}* - Back online`);
    }
  }

  const message = `
✅ *SERVER ALERT - RECOVERED* ✅
━━━━━━━━━━━━━━━━━━━━━

🎉 *Servers Back Online:*
${downtimeInfo.join("\n")}

📢 *Status Update:*
   • All primary servers operational
   • Backup servers deactivated
   • Normal service resumed

🔄 *Action Required:*
   Switch back to your primary server config for best performance.

🙏 *We apologize for any inconvenience caused.*

━━━━━━━━━━━━━━━━━━━━━
🤖 _This is an automated message_
⏰ ${now.toLocaleString("en-US", { timeZone: "Asia/Colombo" })}
`.trim();

  await sendWhatsAppChannelMessage(message);
}

/**
 * Send daily server statistics at 6 PM
 */
export async function sendDailyServerStats(servers: ServerStatus[]): Promise<void> {
  const now = new Date();

  const onlineServers = servers.filter(s => s.isOnline);
  const offlineServers = servers.filter(s => !s.isOnline);

  // Calculate average load
  const avgCpu = onlineServers.length > 0
    ? Math.round(onlineServers.reduce((sum, s) => sum + (s.cpuUsage || 0), 0) / onlineServers.length)
    : 0;
  const avgMem = onlineServers.length > 0
    ? Math.round(onlineServers.reduce((sum, s) => sum + (s.memoryUsage || 0), 0) / onlineServers.length)
    : 0;

  // Build server status list
  const serverStatusList = servers.map(s => {
    if (s.isOnline) {
      const cpu = s.cpuUsage?.toFixed(1) || "N/A";
      const mem = s.memoryUsage?.toFixed(1) || "N/A";
      return `   🟢 *${s.name}*\n      CPU: \`${cpu}%\` | RAM: \`${mem}%\``;
    } else {
      return `   🔴 *${s.name}* - Offline`;
    }
  }).join("\n\n");

  // Health indicator
  let healthEmoji = "🟢";
  let healthStatus = "Excellent";
  if (offlineServers.length > 0) {
    healthEmoji = "🔴";
    healthStatus = "Critical";
  } else if (avgCpu > 80 || avgMem > 80) {
    healthEmoji = "🟡";
    healthStatus = "High Load";
  } else if (avgCpu > 50 || avgMem > 50) {
    healthEmoji = "🟢";
    healthStatus = "Good";
  }

  const message = `
📊 *DAILY SERVER REPORT* 📊
━━━━━━━━━━━━━━━━━━━━━

${healthEmoji} *Overall Health:* ${healthStatus}

📈 *Server Statistics:*
   • Total Servers: \`${servers.length}\`
   • Online: \`${onlineServers.length}\` ✅
   • Offline: \`${offlineServers.length}\` ${offlineServers.length > 0 ? "❌" : ""}

💻 *Average Load:*
   • CPU Usage: \`${avgCpu}%\`
   • Memory Usage: \`${avgMem}%\`

📋 *Individual Server Status:*

${serverStatusList}

━━━━━━━━━━━━━━━━━━━━━
🤖 _This is an automated message_
📅 Daily Report - ${now.toLocaleDateString("en-US", { timeZone: "Asia/Colombo", weekday: "long", year: "numeric", month: "long", day: "numeric" })}
⏰ ${now.toLocaleString("en-US", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit" })}
`.trim();

  await sendWhatsAppChannelMessage(message);
}

/**
 * Get current time in Sri Lanka (UTC+5:30)
 */
function getSriLankaTime(): Date {
  const now = new Date();
  // Sri Lanka is UTC+5:30 (330 minutes ahead)
  const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
  const sriLankaOffset = 5.5 * 60 * 60000; // 5 hours 30 minutes in milliseconds
  return new Date(utcTime + sriLankaOffset);
}

/**
 * Check if we should send daily report (6 PM Sri Lanka time)
 */
export function shouldSendDailyReport(): boolean {
  const sriLankaTime = getSriLankaTime();
  const hour = sriLankaTime.getHours();
  const minute = sriLankaTime.getMinutes();

  console.log(`[WaSender] Sri Lanka time check: ${hour}:${minute.toString().padStart(2, '0')} (looking for 18:45)`);

  // Send at 6:45 PM (18:45) - check within 2 minutes to avoid missing due to timing
  return hour === 18 && minute >= 45 && minute <= 46;
}

// Track if we already sent daily report today (to prevent duplicates)
let lastDailyReportDate: string | null = null;

/**
 * Track which servers were previously offline to detect recovery
 */
let previouslyOfflineServerIds: Set<string> = new Set();

/**
 * Check for status changes and send appropriate notifications
 */
export async function handleServerStatusNotifications(
  currentResults: ServerStatus[]
): Promise<{ notifiedDown: boolean; notifiedUp: boolean; dailyReport: boolean }> {
  const result = { notifiedDown: false, notifiedUp: false, dailyReport: false };

  const now = Date.now();

  const currentOfflineIds = new Set(
    currentResults.filter((s) => !s.isOnline).map((s) => s.id)
  );
  const currentOnlineIds = new Set(
    currentResults.filter((s) => s.isOnline).map((s) => s.id)
  );

  // Track when an outage started for each server
  for (const id of currentOfflineIds) {
    if (!offlineStartTimes.has(id)) {
      offlineStartTimes.set(id, now);
    }
  }

  // Clear timers for servers that are back online
  for (const id of currentOnlineIds) {
    offlineStartTimes.delete(id);
  }

  // Only notify down if outage exceeds the grace period and hasn't been notified yet
  const eligibleOffline = currentResults.filter((s) => {
    if (s.isOnline || notifiedOfflineServerIds.has(s.id)) return false;
    const startedAt = offlineStartTimes.get(s.id) ?? now;
    return now - startedAt >= OUTAGE_GRACE_PERIOD_MS;
  });

  // Notify for recoveries only if we previously sent a down alert
  const recovered = currentResults.filter(
    (s) => s.isOnline && notifiedOfflineServerIds.has(s.id)
  );

  if (eligibleOffline.length > 0) {
    await notifyServersDown(eligibleOffline);
    eligibleOffline.forEach((s) => notifiedOfflineServerIds.add(s.id));
    result.notifiedDown = true;
  }

  if (recovered.length > 0) {
    await notifyServersUp(recovered);
    recovered.forEach((s) => notifiedOfflineServerIds.delete(s.id));
    result.notifiedUp = true;
  }

  // Only track servers as previously offline if we've notified about them
  previouslyOfflineServerIds = new Set(
    currentResults
      .filter((s) => !s.isOnline && notifiedOfflineServerIds.has(s.id))
      .map((s) => s.id)
  );

  // Check for daily report (prevent duplicates using date check)
  const today = getSriLankaTime().toDateString();
  if (shouldSendDailyReport() && lastDailyReportDate !== today) {
    console.log(`[WaSender] Sending daily report for ${today}`);
    await sendDailyServerStats(currentResults);
    lastDailyReportDate = today;
    result.dailyReport = true;
  }

  return result;
}
