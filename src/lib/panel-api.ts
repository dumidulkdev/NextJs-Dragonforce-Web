// 3X-UI Panel API Integration

export interface PanelCredentials {
  domain: string;      // e.g., "panel.example.com" or "192.168.1.1"
  port: number;        // e.g., 2053
  basePath: string;    // e.g., "/randompath" or ""
  username: string;
  password: string;
  useHttps?: boolean;  // Default to true for security
}

export interface PanelLoginResponse {
  success: boolean;
  msg: string;
  obj: null;
}

export interface PanelServerStatus {
  success: boolean;
  msg: string;
  obj: {
    cpu: number;
    cpuCores: number;
    logicalPro: number;
    cpuSpeedMhz: number;
    mem: {
      current: number;
      total: number;
    };
    swap: {
      current: number;
      total: number;
    };
    disk: {
      current: number;
      total: number;
    };
    xray: {
      state: string;
      errorMsg: string;
      version: string;
    };
    uptime: number;
    loads: number[];
    tcpCount: number;
    udpCount: number;
    netIO: {
      up: number;
      down: number;
    };
    netTraffic: {
      sent: number;
      recv: number;
    };
    publicIP: {
      ipv4: string;
      ipv6: string;
    };
    appStats: {
      threads: number;
      mem: number;
      uptime: number;
    };
  } | null;
}

// Build the base URL for the panel
function buildPanelUrl(credentials: PanelCredentials): string {
  // Default to HTTPS unless explicitly set to false
  const useHttps = credentials.useHttps !== false;
  const protocol = useHttps ? "https" : "http";

  const basePath = credentials.basePath
    ? credentials.basePath.startsWith("/")
      ? credentials.basePath
      : `/${credentials.basePath}`
    : "";
  const cleanBasePath = basePath.endsWith("/")
    ? basePath.slice(0, -1)
    : basePath;

  return `${protocol}://${credentials.domain}:${credentials.port}${cleanBasePath}`;
}

// Login to 3X-UI panel and get session cookie
export async function panelLogin(
  credentials: PanelCredentials
): Promise<{ success: boolean; cookie?: string; message: string }> {
  try {
    const baseUrl = buildPanelUrl(credentials);
    const loginUrl = `${baseUrl}/login`;

    console.log(`Attempting login to: ${loginUrl}`);

    const formData = new URLSearchParams();
    formData.append("username", credentials.username);
    formData.append("password", credentials.password);

    // Use AbortController for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout

    const response = await fetch(loginUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
      redirect: "manual", // Don't follow redirects to capture cookies
      signal: controller.signal,
      // @ts-expect-error - Node.js specific option for self-signed certs
      rejectUnauthorized: false,
    });

    clearTimeout(timeoutId);

    // Get cookies from response
    const setCookie = response.headers.get("set-cookie");

    // Try to parse JSON response
    let data: PanelLoginResponse;
    try {
      data = await response.json();
    } catch {
      // If not JSON, check status
      if (response.status === 200 || response.status === 302) {
        return {
          success: true,
          cookie: setCookie || undefined,
          message: "Login successful",
        };
      }
      return {
        success: false,
        message: `Login failed with status ${response.status}`,
      };
    }

    if (data.success) {
      return {
        success: true,
        cookie: setCookie || undefined,
        message: data.msg || "Login successful",
      };
    }

    return {
      success: false,
      message: data.msg || "Invalid credentials",
    };
  } catch (error) {
    console.error("Panel login error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

// Get server status from 3X-UI panel
export async function getPanelServerStatus(
  credentials: PanelCredentials,
  sessionCookie?: string
): Promise<{
  success: boolean;
  status?: PanelServerStatus["obj"];
  message: string;
}> {
  try {
    // First login to get session
    let cookie = sessionCookie;
    if (!cookie) {
      const loginResult = await panelLogin(credentials);
      if (!loginResult.success) {
        return {
          success: false,
          message: loginResult.message,
        };
      }
      cookie = loginResult.cookie;
    }

    const baseUrl = buildPanelUrl(credentials);
    const statusUrl = `${baseUrl}/panel/api/server/status`;

    // Use AbortController for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(statusUrl, {
      method: "GET",
      headers: {
        Cookie: cookie || "",
        Accept: "application/json",
      },
      signal: controller.signal,
      // @ts-expect-error - Node.js specific option for self-signed certs
      rejectUnauthorized: false,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return {
        success: false,
        message: `Failed to get status: ${response.status}`,
      };
    }

    const data: PanelServerStatus = await response.json();

    if (data.success && data.obj) {
      return {
        success: true,
        status: data.obj,
        message: "Status retrieved successfully",
      };
    }

    return {
      success: false,
      message: data.msg || "Failed to get server status",
    };
  } catch (error) {
    console.error("Panel status error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

// Format uptime from seconds to human readable
export function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);

  return parts.length > 0 ? parts.join(" ") : "< 1m";
}

// Format bytes to human readable
export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

// Calculate percentage
export function calculatePercentage(current: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((current / total) * 100);
}
