import {
  ClampToEdgeWrapping,
  LinearFilter,
  NoColorSpace,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  VideoTexture,
} from "three";

export type DisplayMedia =
  | { kind: "image"; src: string }
  | {
      kind: "video";
      src: string;
      autoPlay?: boolean;
      loop?: boolean;
      muted?: boolean;
      playsInline?: boolean;
    };

export type DisplayOptions = {
  accent?: string;
  media?: DisplayMedia;
};

export type ResolvedDisplayOptions = {
  accent: string;
  media?: DisplayMedia;
};

const DEFAULT_ACCENT = "#39ffbe";

export function resolveDisplayOptions(options?: DisplayOptions): ResolvedDisplayOptions {
  return {
    accent: options?.accent ?? DEFAULT_ACCENT,
    media: options?.media,
  };
}

export function createVideoElement(
  media: Extract<DisplayMedia, { kind: "video" }>,
): HTMLVideoElement {
  const video = document.createElement("video");
  video.src = media.src;
  video.crossOrigin = "anonymous";
  video.loop = media.loop ?? true;
  video.muted = media.muted ?? true;
  video.autoplay = media.autoPlay ?? true;
  video.playsInline = media.playsInline ?? true;
  video.preload = "auto";

  return video;
}

export function createDisplayTexture(media: DisplayMedia): Texture | VideoTexture {
  if (media.kind === "video") {
    const texture = new VideoTexture(createVideoElement(media));
    texture.colorSpace = SRGBColorSpace;
    texture.minFilter = LinearFilter;
    texture.magFilter = LinearFilter;
    texture.wrapS = ClampToEdgeWrapping;
    texture.wrapT = ClampToEdgeWrapping;
    return texture;
  }

  const texture = new TextureLoader().load(media.src);
  texture.colorSpace = media.src.endsWith(".hdr") ? NoColorSpace : SRGBColorSpace;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  return texture;
}

export function isVideoTexture(texture: Texture | VideoTexture): texture is VideoTexture {
  return texture instanceof VideoTexture;
}
