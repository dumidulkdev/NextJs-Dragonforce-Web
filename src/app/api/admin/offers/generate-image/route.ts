import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";

// POST - Generate AI image for offer banner
// Using Pollinations.ai - completely free, no API key required!
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { title, description, offer_type, style } = body;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    // Create a prompt for the AI image generation
    // We'll create promotional banner style images
    const stylePresets: Record<string, string> = {
      promotion: "vibrant gradient background, promotional banner, modern sleek design, glowing neon accents",
      discount: "bold sale banner, red and gold colors, festive, discount offer design, eye-catching",
      news: "professional news banner, blue gradient, modern tech style, clean minimal design",
      announcement: "announcement banner, celebratory, confetti, exciting, purple and gold gradient",
      default: "modern promotional banner, dark gradient background with emerald and teal accents, sleek futuristic design"
    };

    const selectedStyle = stylePresets[offer_type || "default"] || stylePresets.default;

    // Create the image prompt
    const prompt = `${selectedStyle}, abstract background without text, suitable for overlaying text, high quality, 16:9 aspect ratio, ${style || ""}`.trim();

    // Pollinations.ai free image generation URL
    // Format: https://image.pollinations.ai/prompt/{prompt}?width=800&height=400
    const encodedPrompt = encodeURIComponent(prompt);
    const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=800&height=400&nologo=true`;

    // Verify the URL works by doing a HEAD request
    try {
      const checkResponse = await fetch(imageUrl, { method: "HEAD" });
      if (!checkResponse.ok) {
        throw new Error("Image generation failed");
      }
    } catch {
      // If HEAD fails, still return the URL - it might work on client
      console.log("HEAD check failed, returning URL anyway");
    }

    return NextResponse.json({
      success: true,
      imageUrl,
      prompt,
      message: "Image URL generated. The image will be created when loaded.",
    });
  } catch (error) {
    console.error("Generate image error:", error);
    return NextResponse.json(
      { error: "Failed to generate image" },
      { status: 500 }
    );
  }
}
