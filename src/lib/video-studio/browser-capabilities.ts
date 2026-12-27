export type BrowserCapabilities = {
  webCodecs: boolean;
  videoEncoder: boolean;
  audioEncoder: boolean;
  h264: boolean;
  vp8: boolean;
  vp9: boolean;
  canDecodeMp4: boolean;
  canDecodeWebm: boolean;
  canDecodeMov: boolean;
  canDecodeM4a: boolean;
};

async function canEncodeVideo(codec: string) {
  if (typeof VideoEncoder === "undefined") return false;
  try {
    const result = await VideoEncoder.isConfigSupported({
      codec,
      width: 1920,
      height: 1080,
      bitrate: 4_000_000,
      framerate: 30,
    });
    return Boolean(result.supported);
  } catch {
    return false;
  }
}

function canDecode(mimeType: string) {
  if (typeof document === "undefined") return false;
  const video = document.createElement("video");
  return video.canPlayType(mimeType) !== "";
}

export async function detectBrowserCapabilities(): Promise<BrowserCapabilities> {
  const webCodecs =
    typeof VideoEncoder !== "undefined" &&
    typeof VideoDecoder !== "undefined" &&
    typeof AudioEncoder !== "undefined";

  const [h264, vp8, vp9] = await Promise.all([
    canEncodeVideo("avc1.42001E"),
    canEncodeVideo("vp8"),
    canEncodeVideo("vp09.00.10.08"),
  ]);

  return {
    webCodecs,
    videoEncoder: typeof VideoEncoder !== "undefined",
    audioEncoder: typeof AudioEncoder !== "undefined",
    h264,
    vp8,
    vp9,
    canDecodeMp4: canDecode('video/mp4; codecs="avc1.42E01E"'),
    canDecodeWebm: canDecode('video/webm; codecs="vp8"'),
    canDecodeMov: canDecode("video/quicktime"),
    canDecodeM4a: canDecode("audio/mp4"),
  };
}
