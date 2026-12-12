
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();

    // يدعم رفع مجموعة صور، مع استمرار دعم الرفع الفردي القديم
    const multipleFiles = formData.getAll("files");
    const singleFile = formData.get("file");

    const files =
      multipleFiles.length > 0
        ? multipleFiles
        : singleFile
          ? [singleFile]
          : [];

    if (files.length === 0) {
      return NextResponse.json(
        { ok: false, error: "لم يتم اختيار صور" },
        { status: 400 }
      );
    }

    if (files.length > 20) {
      return NextResponse.json(
        { ok: false, error: "يمكن رفع 20 صورة كحد أقصى في المرة الواحدة" },
        { status: 400 }
      );
    }

    for (const file of files) {
      if (!(file instanceof File)) {
        return NextResponse.json(
          { ok: false, error: "ملف غير صالح" },
          { status: 400 }
        );
      }

      if (!file.type.startsWith("image/")) {
        return NextResponse.json(
          { ok: false, error: "جميع الملفات يجب أن تكون صورًا" },
          { status: 400 }
        );
      }
    }

    const urls = await Promise.all(
      (files as File[]).map(async (file) => {
        const extension = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "jpg";
        const filename = `products/${Date.now()}-${crypto.randomUUID()}.${extension}`;

        const blob = await put(filename, file, {
          access: "public",
          addRandomSuffix: false,
        });

        return blob.url;
      })
    );

    return NextResponse.json({
      ok: true,
      urls,
      url: urls[0],
    });
  } catch (error) {
    console.error("Upload error:", error);

    return NextResponse.json(
      {
        ok: false,
        error: "فشل في رفع الصور",
      },
      { status: 500 }
    );
  }
}
