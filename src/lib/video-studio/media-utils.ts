import type {
  EditorAssetType,
  MediaMetadata,
} from "@/lib/video-studio/editor-types";
import type { BrowserCapabilities } from "@/lib/video-studio/browser-capabilities";

export const MAX_MEDIA_FILE_SIZE = 50 * 1024 * 1024;

export type MediaValidation = {
  kind: EditorAssetType;
  mimeType: string;
};

export type ExtractedMedia = {
  metadata: MediaMetadata;
  thumbnailBlob: Blob | null;
};

export function uploadBlobWithProgress(
  signedUrl: string,
  blob: Blob,
  fileName: string,
  onProgress: (percent: number) => void,
  onXhr: (xhr: XMLHttpRequest) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    onXhr(xhr);
    xhr.open("PUT", signedUrl);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      reject(new Error(`Upload falhou (HTTP ${xhr.status}).`));
    };
    xhr.onerror = () => reject(new Error("Não foi possível enviar o arquivo."));
    xhr.onabort = () => reject(new Error("Upload cancelado."));
    const formData = new FormData();
    formData.append("cacheControl", "3600");
    formData.append("", blob, fileName);
    xhr.send(formData);
  });
}

function inferMimeType(file: File) {
  if (file.type) {
    const mimeType = file.type.toLocaleLowerCase();
    return mimeType === "audio/x-m4a" ? "audio/mp4" : mimeType;
  }
  const extension = file.name.split(".").pop()?.toLocaleLowerCase();
  const mimeTypes: Record<string, string> = {
    mp4: "video/mp4",
    webm: "video/webm",
    mov: "video/quicktime",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    mp3: "audio/mpeg",
    wav: "audio/wav",
    m4a: "audio/mp4",
  };
  return extension ? mimeTypes[extension] ?? "" : "";
}

export function validateMediaFile(
  file: File,
  capabilities: BrowserCapabilities,
): MediaValidation {
  if (file.size <= 0) {
    throw new Error(`"${file.name}" está vazio.`);
  }
  if (file.size > MAX_MEDIA_FILE_SIZE) {
    throw new Error(`"${file.name}" excede o limite de 50 MB.`);
  }

  const mimeType = inferMimeType(file);
  if (mimeType.startsWith("video/")) {
    if (mimeType === "video/quicktime" && !capabilities.canDecodeMov) {
      throw new Error(`"${file.name}" usa MOV, mas este navegador não consegue decodificá-lo.`);
    }
    if (
      !["video/mp4", "video/webm", "video/quicktime"].includes(mimeType)
    ) {
      throw new Error(`"${file.name}" não é um formato de vídeo aceito.`);
    }
    return { kind: "video", mimeType };
  }

  if (mimeType.startsWith("image/")) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(mimeType)) {
      throw new Error(`"${file.name}" não é um formato de imagem aceito.`);
    }
    return { kind: "image", mimeType };
  }

  if (mimeType.startsWith("audio/")) {
    if (mimeType === "audio/mp4" && !capabilities.canDecodeM4a) {
      throw new Error(`"${file.name}" usa M4A, mas este navegador não consegue decodificá-lo.`);
    }
    if (!["audio/mpeg", "audio/wav", "audio/mp4"].includes(mimeType)) {
      throw new Error(`"${file.name}" não é um formato de áudio aceito.`);
    }
    return { kind: "audio", mimeType };
  }

  throw new Error(`"${file.name}" possui um tipo de mídia não suportado.`);
}

function loadMediaElement(file: File, kind: "video" | "audio") {
  return new Promise<HTMLVideoElement | HTMLAudioElement>((resolve, reject) => {
    const element =
      kind === "video"
        ? document.createElement("video")
        : document.createElement("audio");
    const objectUrl = URL.createObjectURL(file);
    element.preload = "metadata";
    element.onloadedmetadata = () => {
      element.dataset.objectUrl = objectUrl;
      resolve(element);
    };
    element.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Não foi possível ler os metadados deste arquivo."));
    };
    element.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("Não foi possível gerar a miniatura.")),
      "image/jpeg",
      0.82,
    );
  });
}

async function createImageThumbnail(file: File) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Não foi possível ler a imagem."));
      image.src = objectUrl;
    });
    const maxWidth = 320;
    const scale = Math.min(1, maxWidth / image.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas não disponível.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvasToBlob(canvas);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function createVideoThumbnail(element: HTMLVideoElement) {
  const objectUrl = element.dataset.objectUrl;
  try {
    await new Promise<void>((resolve, reject) => {
      element.onseeked = () => resolve();
      element.onerror = () => reject(new Error("Não foi possível carregar o vídeo."));
      element.currentTime = Math.min(1, element.duration / 2);
    });
    const canvas = document.createElement("canvas");
    const maxWidth = 320;
    const scale = Math.min(1, maxWidth / element.videoWidth);
    canvas.width = Math.max(1, Math.round(element.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(element.videoHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas não disponível.");
    context.drawImage(element, 0, 0, canvas.width, canvas.height);
    return canvasToBlob(canvas);
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

export async function extractMediaMetadata(
  file: File,
  kind: EditorAssetType,
): Promise<ExtractedMedia> {
  if (kind === "image") {
    const objectUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Não foi possível decodificar a imagem."));
        image.src = objectUrl;
      });
      const thumbnailBlob = await createImageThumbnail(file);
      return {
        metadata: {
          width: image.naturalWidth,
          height: image.naturalHeight,
          mimeType: inferMimeType(file),
          fileSize: file.size,
        },
        thumbnailBlob,
      };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const element = await loadMediaElement(file, kind);
  if (kind === "video") {
    const video = element as HTMLVideoElement;
    const thumbnailBlob = await createVideoThumbnail(video);
    return {
      metadata: {
        durationSeconds: Number.isFinite(video.duration) ? video.duration : undefined,
        width: video.videoWidth,
        height: video.videoHeight,
        mimeType: inferMimeType(file),
        fileSize: file.size,
      },
      thumbnailBlob,
    };
  }

  const audio = element as HTMLAudioElement;
  const objectUrl = audio.dataset.objectUrl;
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  return {
    metadata: {
      durationSeconds: Number.isFinite(audio.duration) ? audio.duration : undefined,
      mimeType: inferMimeType(file),
      fileSize: file.size,
    },
    thumbnailBlob: null,
  };
}

export function formatFileSize(bytes: number | null) {
  if (!bytes) return "0 B";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDuration(seconds: number | undefined) {
  if (!seconds || !Number.isFinite(seconds)) return "Sem duração";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}
