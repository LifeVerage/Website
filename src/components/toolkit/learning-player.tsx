"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/client-api";
import { HEARTBEAT_SECONDS } from "@/lib/constants";
import { formatClock } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ENDED, loadYouTubeApi, PAUSED, PLAYING, type YTPlayer } from "@/lib/youtube/player-api";

type Heartbeat = {
  outcome: string;
  session_id: string;
  valid_watched_seconds: number;
  progress_percentage: number;
  milestone_completed: boolean;
  unlocked: boolean;
};

type Props = {
  video: { id: string; youtubeId: string; title: string; duration: number; thumbnail: string | null };
  signedIn: boolean;
  signInHref: string;
  needsMilestone: boolean;
  hideSignInPrompt?: boolean;
  initial: { watched: number; position: number; milestone: boolean };
};

/**
 * The browser only reports position and state. The server decides what counts, using its own clock,
 * so nothing here is trusted: see record_watch_heartbeat() in the migrations.
 */
export function LearningPlayer({ video, signedIn, signInHref, needsMilestone, hideSignInPrompt, initial }: Props) {
  const router = useRouter();
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const session = useRef<string | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const tick = useRef({ position: 0, at: 0, sentAt: 0, sentPosition: 0, playing: false });
  const gained = useRef(true);

  const [state, setState] = useState<"poster" | "loading" | "ready" | "failed">("poster");
  const [watched, setWatched] = useState(initial.watched);
  const [live, setLive] = useState(0);
  const [milestone, setMilestone] = useState(initial.milestone);
  const [notice, setNotice] = useState<string | null>(null);
  const saved = useRef({ watched: initial.watched, milestone: initial.milestone, unlocked: false });

  const send = useCallback(
    (position: number, playing: boolean, keepalive = false) => {
      if (!signedIn) return;
      const rate = player.current?.getPlaybackRate?.() ?? 1;
      tick.current.sentAt = performance.now();
      tick.current.sentPosition = position;
      const run = async () => {
        const result = await apiRequest<Heartbeat>("/api/watch/heartbeat", {
          method: "POST",
          keepalive,
          body: { video_id: video.id, session_id: session.current, position, playing, playback_rate: rate },
        });
        if (!result.ok) {
          setNotice(result.status === 401 ? "Your session has ended. Sign in again to keep saving progress." : "Progress is not being saved right now. We will keep trying.");
          return;
        }
        const beat = result.data;
        if (beat.outcome === "session_closed") {
          session.current = null;
          player.current?.pauseVideo();
          setNotice("This video is playing in another tab or device. Press play to continue here instead.");
          return;
        }
        session.current = beat.session_id;
        const now = Number(beat.valid_watched_seconds);
        gained.current = beat.outcome === "started" || beat.outcome === "resumed" || now > saved.current.watched;
        setNotice(null);
        setWatched(now);
        setLive(0);
        setMilestone(beat.milestone_completed);
        if ((beat.milestone_completed && !saved.current.milestone) || (beat.unlocked && !saved.current.unlocked)) router.refresh();
        saved.current = { watched: now, milestone: beat.milestone_completed, unlocked: beat.unlocked };
      };
      // keepalive requests go out while the page is closing, so they cannot wait in line
      if (keepalive) void run();
      else queue.current = queue.current.then(run, run);
    },
    [router, signedIn, video.id],
  );

  useEffect(() => {
    if (state !== "ready") return;
    const timer = setInterval(() => {
      const p = player.current;
      const t = tick.current;
      if (!p || !t.playing) return;
      const position = p.getCurrentTime();
      const at = performance.now();
      const expected = ((at - t.at) / 1000) * p.getPlaybackRate();
      if (Math.abs(position - t.position - expected) > 2) {
        // The viewer jumped: close the part really played, then start again from the new place.
        send(t.position, false);
        send(position, true);
      } else if (at - t.sentAt >= HEARTBEAT_SECONDS * 1000) {
        send(position, true);
      } else if (gained.current) {
        setLive(Math.max(0, position - t.sentPosition));
      }
      t.position = position;
      t.at = at;
    }, 1000);
    const leaving = () => {
      if (tick.current.playing && player.current) send(player.current.getCurrentTime(), false, true);
    };
    window.addEventListener("pagehide", leaving);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pagehide", leaving);
    };
  }, [send, state]);

  useEffect(
    () => () => {
      if (tick.current.playing && player.current) send(player.current.getCurrentTime(), false, true);
      player.current?.destroy();
    },
    [send],
  );

  async function start() {
    setState("loading");
    try {
      const YT = await loadYouTubeApi();
      const target = document.createElement("div");
      mount.current!.replaceChildren(target);
      const resumeAt = initial.position > 5 && initial.position < video.duration - 10 ? Math.floor(initial.position) : 0;
      new YT.Player(target, {
        videoId: video.youtubeId,
        host: "https://www.youtube-nocookie.com",
        width: "100%",
        height: "100%",
        playerVars: { autoplay: 1, start: resumeAt, rel: 0, playsinline: 1, origin: window.location.origin },
        events: {
          onReady: ({ target: p }) => {
            player.current = p;
            setState("ready");
            p.playVideo();
          },
          onStateChange: ({ data, target: p }) => {
            const t = tick.current;
            const position = p.getCurrentTime();
            if (data === PLAYING && !t.playing) {
              t.playing = true;
              t.position = position;
              t.at = performance.now();
              send(position, true);
            } else if ((data === PAUSED || data === ENDED) && t.playing) {
              t.playing = false;
              // a pause caused by dragging the bar already reports the new place
              send(Math.abs(position - t.position) > 2.5 * p.getPlaybackRate() ? t.position : position, false);
            }
          },
          onError: () => setState("failed"),
        },
      });
    } catch {
      setState("failed");
    }
  }

  const required = video.duration / 2;
  const shown = Math.min(video.duration, watched + live);
  const percent = Math.min(100, (shown / video.duration) * 100);
  const poster = video.thumbnail ?? `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`;

  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-lg border bg-black">
        <div ref={mount} className="size-full [&>iframe]:size-full" />
        {state !== "ready" && (
          <div className="absolute inset-0">
            <Image src={poster} alt="" fill priority sizes="(min-width: 1024px) 720px, 100vw" className="object-cover" unoptimized={!poster.startsWith("https://i.ytimg.com/")} />
            <div className="absolute inset-0 flex items-center justify-center bg-black/45">
              {state === "failed" ? (
                <div className="max-w-sm p-4 text-center text-white">
                  <p>The video did not load. An ad blocker or network filter may be blocking YouTube.</p>
                  <div className="mt-4 flex justify-center gap-3">
                    <Button onClick={start}>Try again</Button>
                    <Button asChild variant="outline" className="border-white/60 text-white">
                      <a href={`https://www.youtube.com/watch?v=${video.youtubeId}`} target="_blank" rel="noopener noreferrer">Open on YouTube</a>
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={start}
                  disabled={state === "loading"}
                  className="flex size-20 items-center justify-center rounded-full bg-primary text-primary-foreground outline-none transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-white"
                  aria-label={`${initial.position > 5 ? `Continue from ${formatClock(initial.position)}` : "Play"}: ${video.title}`}
                >
                  {state === "loading" ? <Loader2 className="size-8 animate-spin" /> : <Play className="ml-1 size-8 fill-current" />}
                </button>
              )}
            </div>
            {state === "poster" && initial.position > 5 && (
              <p className="nums absolute bottom-3 left-3 rounded-md bg-black/80 px-3 py-1.5 text-sm text-white">Continue from {formatClock(initial.position)}</p>
            )}
          </div>
        )}
      </div>

      {signedIn ? (
        <div className="mt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="font-display font-semibold">{milestone ? "Learning milestone complete" : "Your progress"}</p>
            <p className="nums text-sm text-muted-foreground">{formatClock(shown)} watched of {formatClock(video.duration)}</p>
          </div>
          <div
            className="relative mt-3 h-2.5 rounded-full bg-surface ring-1 ring-border"
            role="progressbar"
            aria-label="Video progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(percent)}
          >
            <div className={cn("h-full rounded-full transition-[width] duration-1000 ease-linear", milestone ? "bg-success" : "bg-primary")} style={{ width: `${percent}%` }} />
            <span aria-hidden className="absolute -inset-y-1.5 left-1/2 w-px bg-foreground/70" />
          </div>
          <div className="mt-2.5 flex justify-center text-sm">
            <p className={cn("nums flex items-center gap-1.5", milestone ? "text-success" : "text-muted-foreground")}>
              {milestone ? <><Check aria-hidden className="size-4" /> Halfway reached</> : `Milestone at ${formatClock(required)}`}
            </p>
          </div>
          {!milestone && needsMilestone && (
            <p className="mt-2 text-sm text-muted-foreground">Parts you skip are not counted, and a repeated part counts once. You can stop and come back at any time.</p>
          )}
          {notice && <p role="status" className="mt-3 rounded-md border border-brass/50 px-4 py-3 text-sm">{notice}</p>}
        </div>
      ) : !hideSignInPrompt ? (
        <p className="mt-4 text-sm text-muted-foreground">
          You are watching without an account, so progress is not saved. <Link href={signInHref} className="link">Sign in to save it</Link>
        </p>
      ) : null}
    </div>
  );
}
