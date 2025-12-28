import { Client } from "ssh2";

export interface SSHCredentials {
  host: string;
  port: number;
  username: string;
  password?: string;
  privateKey?: string;
}

export interface ServerHealth {
  isOnline: boolean;
  cpuUsage: number;
  memoryUsage: number;
  diskUsage: number;
  uptime: string;
  loadAverage: number;
  error?: string;
}

// Execute SSH command and return output
function executeSSHCommand(
  credentials: SSHCredentials,
  command: string
): Promise<string> {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    let output = "";

    conn
      .on("ready", () => {
        conn.exec(command, (err, stream) => {
          if (err) {
            conn.end();
            reject(err);
            return;
          }

          stream
            .on("close", () => {
              conn.end();
              resolve(output.trim());
            })
            .on("data", (data: Buffer) => {
              output += data.toString();
            })
            .stderr.on("data", (data: Buffer) => {
              // Ignore stderr for now
              console.error("SSH stderr:", data.toString());
            });
        });
      })
      .on("error", (err) => {
        reject(err);
      })
      .connect({
        host: credentials.host,
        port: credentials.port,
        username: credentials.username,
        password: credentials.password,
        privateKey: credentials.privateKey,
        readyTimeout: 10000, // 10 second timeout
        keepaliveInterval: 5000,
      });
  });
}

// Check server health via SSH
export async function checkServerHealth(
  credentials: SSHCredentials
): Promise<ServerHealth> {
  try {
    // Combined command to get all stats in one SSH session
    const statsCommand = `
      echo "CPU:$(top -bn1 | grep 'Cpu(s)' | awk '{print $2}' | cut -d'%' -f1 2>/dev/null || echo '0')"
      echo "MEM:$(free | grep Mem | awk '{printf "%.1f", $3/$2 * 100.0}' 2>/dev/null || echo '0')"
      echo "DISK:$(df -h / | awk 'NR==2 {gsub(/%/,""); print $5}' 2>/dev/null || echo '0')"
      echo "UPTIME:$(uptime -p 2>/dev/null || uptime | awk -F'up' '{print $2}' | awk -F',' '{print $1}' || echo 'unknown')"
      echo "LOAD:$(cat /proc/loadavg | awk '{print $1}' 2>/dev/null || echo '0')"
    `;

    const output = await executeSSHCommand(credentials, statsCommand);
    const lines = output.split("\n");

    let cpuUsage = 0;
    let memoryUsage = 0;
    let diskUsage = 0;
    let uptime = "unknown";
    let loadAverage = 0;

    for (const line of lines) {
      if (line.startsWith("CPU:")) {
        cpuUsage = parseFloat(line.replace("CPU:", "")) || 0;
      } else if (line.startsWith("MEM:")) {
        memoryUsage = parseFloat(line.replace("MEM:", "")) || 0;
      } else if (line.startsWith("DISK:")) {
        diskUsage = parseFloat(line.replace("DISK:", "")) || 0;
      } else if (line.startsWith("UPTIME:")) {
        uptime = line.replace("UPTIME:", "").trim() || "unknown";
      } else if (line.startsWith("LOAD:")) {
        loadAverage = parseFloat(line.replace("LOAD:", "")) || 0;
      }
    }

    // Calculate overall load percentage (weighted average)
    const overallLoad = Math.round((cpuUsage * 0.4 + memoryUsage * 0.4 + diskUsage * 0.2));

    return {
      isOnline: true,
      cpuUsage: Math.round(cpuUsage),
      memoryUsage: Math.round(memoryUsage),
      diskUsage: Math.round(diskUsage),
      uptime,
      loadAverage: overallLoad,
    };
  } catch (error) {
    console.error("SSH health check error:", error);
    return {
      isOnline: false,
      cpuUsage: 0,
      memoryUsage: 0,
      diskUsage: 0,
      uptime: "offline",
      loadAverage: 0,
      error: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

// Test SSH connection
export async function testSSHConnection(
  credentials: SSHCredentials
): Promise<{ success: boolean; message: string }> {
  try {
    const output = await executeSSHCommand(credentials, "echo 'Connection successful'");
    if (output.includes("Connection successful")) {
      return { success: true, message: "SSH connection successful" };
    }
    return { success: false, message: "Unexpected response from server" };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Connection failed",
    };
  }
}
