import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function GET(request) {
  const { errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || "";
    const search = (searchParams.get("search") || "").trim().toLowerCase();

    let notices = await repo.findAll("notices", {}, { publishDate: -1 });
    if (category && category !== "All") {
      notices = notices.filter((n) => n.category === category);
    }
    if (search) {
      notices = notices.filter(
        (n) =>
          n.title?.toLowerCase().includes(search) ||
          n.content?.toLowerCase().includes(search)
      );
    }

    notices.sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));
    return NextResponse.json({ notices });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to load notices" }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireApiAuth(request, "notices");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const content = String(body.content || "").trim();

    if (!title || !content) {
      return NextResponse.json({ error: "Notice title and content are required" }, { status: 400 });
    }

    const created = await repo.create("notices", {
      title,
      content,
      category: body.category || "General",
      priority: body.priority || "Normal",
      isPinned: Boolean(body.isPinned),
      publishDate: body.publishDate || new Date().toISOString().split("T")[0],
      expiryDate: body.expiryDate || "",
      audience: body.audience || "All",
      authorName: user.name,
    });

    await repo.logActivity({
      type: "notice",
      title: `Notice posted: ${created.title}`,
      description: `Category: ${created.category} (${created.audience}).`,
      actor: user.name,
    });

    return NextResponse.json({ notice: created, message: "Notice published successfully" }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to publish notice" }, { status: 500 });
  }
}
