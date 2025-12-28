// SMS notification helper for admin alerts

const ADMIN_PHONE = "94767722791";

interface OrderNotificationData {
  orderId: string;
  userPhone: string;
  userName: string | null;
  packageName: string;
  serverName: string;
  serverTier: string;
  quantity: number;
  totalPrice: number;
  verificationToken: string;
}

export async function sendAdminOrderNotification(data: OrderNotificationData): Promise<boolean> {
  try {
    const tierLabel = data.serverTier === "highend" ? "High-End" : "Low-End";
    const configTypes = data.serverTier === "highend" ? "High-End + Torrent" : "Low-End";

    const message = `🛒 NEW ORDER!
Token: ${data.verificationToken}
User: ${data.userName || "N/A"} (${data.userPhone})
Package: ${data.packageName}
Server: ${data.serverName} (${tierLabel})
Configs: ${configTypes}
Qty: ${data.quantity}
Total: LKR ${data.totalPrice.toLocaleString()}

Check admin panel to approve.`;

    const response = await fetch("https://app.text.lk/api/v3/sms/send", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.TEXTLK_API_KEY}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        recipient: ADMIN_PHONE,
        sender_id: process.env.TEXTLK_SENDER_ID || "DragonForce",
        type: "plain",
        message: message,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("Admin SMS notification failed:", result);
      return false;
    }

    console.log("Admin SMS notification sent successfully");
    return true;
  } catch (error) {
    console.error("Admin SMS notification error:", error);
    return false;
  }
}
