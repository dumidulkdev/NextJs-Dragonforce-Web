import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { cookies } from "next/headers";

export interface BackupServerConfig {
  panel: {
    domain: string;
    port: number;
    basePath: string;
    username: string;
    password: string;
    useHttps: boolean;
  };
  clientUuids: Array<{
    uuid: string;
    name: string;
    enabled: boolean;
  }>;
  notifications: {
    adminPhone: string;
    enableSms: boolean;
  };
}

const DEFAULT_CONFIG: BackupServerConfig = {
  panel: {
    domain: "",
    port: 2222,
    basePath: "",
    username: "",
    password: "",
    useHttps: true,
  },
  clientUuids: [],
  notifications: {
    adminPhone: "",
    enableSms: true,
  },
};

// GET - Get backup server configuration
export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("session_token")?.value;

    if (!sessionToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Verify admin session
    const { data: session } = await supabase
      .from("sessions")
      .select("user_id, expires_at")
      .eq("token", sessionToken)
      .single();

    if (!session || new Date(session.expires_at) < new Date()) {
      return NextResponse.json({ error: "Session expired" }, { status: 401 });
    }

    // Check if user is admin
    const { data: user } = await supabase
      .from("users")
      .select("is_admin")
      .eq("id", session.user_id)
      .single();

    if (!user?.is_admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get backup server config from app_settings
    const { data: setting } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "backup_server_config")
      .single();

    if (setting?.value) {
      return NextResponse.json(setting.value as BackupServerConfig);
    }

    return NextResponse.json(DEFAULT_CONFIG);
  } catch (error) {
    console.error("Get backup server config error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST - Update backup server configuration
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("session_token")?.value;

    if (!sessionToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Verify admin session
    const { data: session } = await supabase
      .from("sessions")
      .select("user_id, expires_at")
      .eq("token", sessionToken)
      .single();

    if (!session || new Date(session.expires_at) < new Date()) {
      return NextResponse.json({ error: "Session expired" }, { status: 401 });
    }

    // Check if user is admin
    const { data: user } = await supabase
      .from("users")
      .select("is_admin")
      .eq("id", session.user_id)
      .single();

    if (!user?.is_admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const config: BackupServerConfig = await request.json();

    // Validate config
    if (!config.panel) {
      return NextResponse.json(
        { error: "Panel configuration is required" },
        { status: 400 }
      );
    }

    // Upsert the config
    const { error } = await supabase.from("app_settings").upsert(
      {
        key: "backup_server_config",
        value: config,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

    if (error) {
      console.error("Failed to save backup server config:", error);
      return NextResponse.json(
        { error: "Failed to save configuration" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Backup server configuration saved",
    });
  } catch (error) {
    console.error("Save backup server config error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
