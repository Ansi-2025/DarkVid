import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { createClient } from "@/lib/supabase/server";
import { withTimeout } from "@/lib/with-timeout";

export const runtime = "nodejs";

type IndexRequest = {
  documentId?: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function splitTextIntoChunks(text: string, chunkSize = 1200, overlap = 150) {
  const normalized = text.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
  if (!normalized) return [];

  const chunks: string[] = [];
  let start = 0;
  while (start < normalized.length) {
    const end = Math.min(start + chunkSize, normalized.length);
    const slice = normalized.slice(start, end);
    const breakAt = slice.lastIndexOf("\n\n");
    const chunkEnd = breakAt > chunkSize * 0.55 ? start + breakAt : end;
    const chunk = normalized.slice(start, chunkEnd).trim();
    if (chunk) chunks.push(chunk);
    if (chunkEnd >= normalized.length) break;
    start = Math.max(chunkEnd - overlap, start + 1);
  }

  return chunks;
}

function stageForCategory(category: string) {
  const stages: Record<string, string> = {
    "Geração de imagens": "image",
    "Geração de vídeos": "text_to_video",
    "Image-to-Video": "image_to_video",
    "Text-to-Video": "text_to_video",
    "Continuidade visual": "continuity",
    Personagens: "continuity",
    Narração: "narration",
    Áudio: "audio",
    Edição: "editing",
    Exportação: "editing",
    Thumbnails: "thumbnail",
  };
  return stages[category] ?? null;
}

async function extractPdfText(buffer: Buffer) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const document = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pages: string[] = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(
      content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" "),
    );
  }
  return pages.join("\n\n");
}

async function extractText(buffer: Buffer, mimeType: string, fileName: string) {
  const normalizedMime = mimeType.toLocaleLowerCase();
  const normalizedName = fileName.toLocaleLowerCase();

  if (normalizedMime.includes("pdf") || normalizedName.endsWith(".pdf")) {
    return extractPdfText(buffer);
  }

  if (
    normalizedMime.includes("word") ||
    normalizedMime.includes("officedocument.wordprocessingml") ||
    normalizedName.endsWith(".docx")
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  if (
    normalizedMime.includes("text") ||
    normalizedMime.includes("json") ||
    normalizedMime.includes("csv") ||
    normalizedName.endsWith(".txt") ||
    normalizedName.endsWith(".md") ||
    normalizedName.endsWith(".markdown") ||
    normalizedName.endsWith(".csv") ||
    normalizedName.endsWith(".json")
  ) {
    return buffer.toString("utf8");
  }

  throw new Error("Formato de documento não suportado.");
}

async function markDocumentFailed(
  supabase: Awaited<ReturnType<typeof createClient>>,
  documentId: string,
) {
  if (!supabase) return;
  await supabase
    .from("knowledge_documents")
    .update({ processing_status: "failed" })
    .eq("id", documentId);
}

async function handlePost(request: Request) {
  let body: IndexRequest;
  try {
    const parsed: unknown = await request.json();
    if (!isRecord(parsed)) {
      return NextResponse.json({ error: "O conteúdo enviado precisa ser um objeto JSON." }, { status: 400 });
    }
    body = parsed as IndexRequest;
  } catch {
    return NextResponse.json({ error: "O conteúdo enviado não é um JSON válido." }, { status: 400 });
  }

  const documentId = typeof body.documentId === "string" ? body.documentId : "";
  if (!documentId || documentId.length > 100) {
    return NextResponse.json({ error: "Documento inválido." }, { status: 400 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase não configurado." }, { status: 503 });
  }

  let userId: string;
  try {
    const { data: userData, error: userError } = await withTimeout(
      supabase.auth.getUser(),
      "Verificação da sessão",
    );
    if (userError || !userData.user) {
      return NextResponse.json({ error: "Entre na sua conta para indexar documentos." }, { status: 401 });
    }
    userId = userData.user.id;
  } catch {
    return NextResponse.json({ error: "Não foi possível verificar a sessão." }, { status: 502 });
  }

  const { data: document, error: documentError } = await withTimeout(
    supabase
      .from("knowledge_documents")
      .select("id, owner_id, name, category, storage_bucket, storage_path, mime_type, source_url")
      .eq("id", documentId)
      .eq("owner_id", userId)
      .maybeSingle(),
    "Leitura do documento",
  );
  if (documentError) {
    return NextResponse.json({ error: "Não foi possível ler o documento." }, { status: 500 });
  }
  if (!document) {
    return NextResponse.json({ error: "Documento não encontrado." }, { status: 404 });
  }
  if (!document.storage_bucket || !document.storage_path) {
    return NextResponse.json(
      { error: "Links externos são armazenados como fonte, mas não são indexados automaticamente." },
      { status: 400 },
    );
  }

  try {
    const { data: fileData, error: downloadError } = await withTimeout(
      supabase.storage.from(document.storage_bucket).download(document.storage_path),
      "Download do documento",
      60000,
    );
    if (downloadError || !fileData) {
      throw new Error(downloadError?.message || "Não foi possível baixar o documento.");
    }

    const text = await extractText(
      Buffer.from(await fileData.arrayBuffer()),
      document.mime_type ?? "",
      document.name,
    );
    const chunks = splitTextIntoChunks(text);
    if (chunks.length === 0) {
      throw new Error("O documento não contém texto extraível.");
    }

    const { error: deleteError } = await withTimeout(
      supabase.from("knowledge_chunks").delete().eq("document_id", document.id),
      "Limpeza dos trechos anteriores",
    );
    if (deleteError) throw deleteError;

    const { error: insertError } = await withTimeout(
      supabase.from("knowledge_chunks").insert(
        chunks.map((content) => ({
          owner_id: userId,
          document_id: document.id,
          category: document.category,
          content,
          source_url: document.source_url,
          stage: stageForCategory(document.category),
          embedding_status: "not_generated",
        })),
      ),
      "Indexação dos trechos",
      60000,
    );
    if (insertError) throw insertError;

    const { error: updateError } = await withTimeout(
      supabase
        .from("knowledge_documents")
        .update({ processing_status: "indexed" })
        .eq("id", document.id),
      "Atualização do status do documento",
    );
    if (updateError) throw updateError;

    return NextResponse.json({ indexedChunks: chunks.length });
  } catch (indexError) {
    await markDocumentFailed(supabase, document.id);
    return NextResponse.json(
      {
        error:
          indexError instanceof Error
            ? indexError.message
            : "Não foi possível indexar o documento.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    return await handlePost(request);
  } catch {
    return NextResponse.json(
      { error: "Não foi possível preparar a indexação do documento." },
      { status: 500 },
    );
  }
}
