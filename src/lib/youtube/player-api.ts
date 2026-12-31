// The small part of the YouTube IFrame Player API that this app uses.
export interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlaybackRate(): number;
  getPlayerState(): number;
  destroy(): void;
}
type Events = {
  onReady?: (event: { target: YTPlayer }) => void;
  onStateChange?: (event: { data: number; target: YTPlayer }) => void;
  onError?: (event: { data: number }) => void;
};
interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: { videoId: string; host?: string; width?: string; height?: string; playerVars?: Record<string, string | number>; events?: Events },
  ) => YTPlayer;
}
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const PLAYING = 1;
export const PAUSED = 2;
export const ENDED = 0;

let loading: Promise<YTNamespace> | null = null;

export function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  loading ??= new Promise((resolve, reject) => {
    const fail = () => {
      loading = null;
      reject(new Error("YouTube did not load"));
    };
    const timer = setTimeout(fail, 15000);
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      resolve(window.YT!);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      clearTimeout(timer);
      script.remove();
      fail();
    };
    document.head.append(script);
  });
  return loading;
}
