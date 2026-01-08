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

interface UserOrderNotificationData extends OrderNotificationData {
  adminNotes?: string | null;
}

export async function sendUserOrderPlacedNotification(
  data: UserOrderNotificationData
): Promise<boolean> {
  try {
    const tierLabel = data.serverTier === "highend" ? "High-End" : data.serverTier === "torrent" ? "Torrent" : "Low-End";
    const message = `✅ DragonForce Order Received
Order ID: ${data.orderId}
Package: ${data.packageName}
Server: ${data.serverName} (${tierLabel})
Qty: ${data.quantity}
Total: LKR ${data.totalPrice.toLocaleString()}
Token: ${data.verificationToken}

Status: Pending approval. We'll notify you once processed.`;

    const response = await fetch("https://app.text.lk/api/v3/sms/send", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.TEXTLK_API_KEY}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        recipient: data.userPhone,
        sender_id: process.env.TEXTLK_SENDER_ID || "DragonForce",
        type: "plain",
        message,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("User order SMS failed:", result);
      return false;
    }

    console.log("User order SMS sent successfully");
    return true;
  } catch (error) {
    console.error("User order SMS error:", error);
    return false;
  }
}

export async function sendUserOrderStatusNotification(
  data: UserOrderNotificationData,
  status: "approved" | "rejected"
): Promise<boolean> {
  try {
    const tierLabel = data.serverTier === "highend" ? "High-End" : data.serverTier === "torrent" ? "Torrent" : "Low-End";
    const statusLine = status === "approved"
      ? "✅ Your order has been approved."
      : "❌ Your order has been rejected.";
    const adminNote = data.adminNotes ? `\nNote: ${data.adminNotes}` : "";
    const followUp = status === "approved"
      ? "\nConfigs are now available in your dashboard."
      : "\nIf you need help, please contact support.";

    const message = `DragonForce Order Update
Order ID: ${data.orderId}
Package: ${data.packageName}
Server: ${data.serverName} (${tierLabel})
Status: ${status.toUpperCase()}
${statusLine}${adminNote}${followUp}`;

    const response = await fetch("https://app.text.lk/api/v3/sms/send", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.TEXTLK_API_KEY}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        recipient: data.userPhone,
        sender_id: process.env.TEXTLK_SENDER_ID || "DragonForce",
        type: "plain",
        message,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("User status SMS failed:", result);
      return false;
    }

    console.log("User status SMS sent successfully");
    return true;
  } catch (error) {
    console.error("User status SMS error:", error);
    return false;
  }
}
