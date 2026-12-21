import { useEffect, useState } from "react";

// Recorded lesson video: one video file, played with the browser's own player
// (play, seek, speed, full screen). Block shape (cvp_training_lessons.content_blocks):
//   { type: "recording", title?, src?, storage_path?, poster?, download?,
//     subtitles?: [{ lang, label?, src?, storage_path? }] }
// src is a full URL (for example the public training-media bucket). The vendor
// portal plays src only: a storage_path (private bucket) is for staff, and is
// signed by the admin portal. Subtitles are WebVTT files, addressed by src.
export interface RecordingSubtitle { lang: string; label?: string; src?: string; storage_path?: string }
export interface RecordingBlockData {
  type: "recording";
  title?: string;
  src?: string;
  storage_path?: string;
  poster?: string;
  download?: boolean;
  subtitles?: RecordingSubtitle[];
}

async function resolveUrl(src?: string, _storagePath?: string): Promise<string | null> {
  return src ?? null;
}

interface Track { lang: string; label: string; url: string }

export function LessonRecording({ block }: { block: RecordingBlockData }) {
  const [src, setSrc] = useState<string | null>(block.src ?? null);
  const [failed, setFailed] = useState(false);
  const [tracks, setTracks] = useState<Track[]>([]);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    resolveUrl(block.src, block.storage_path).then((url) => {
      if (cancelled) return;
      if (url) setSrc(url); else setFailed(true);
    });
    return () => { cancelled = true; };
  }, [block.src, block.storage_path]);

  // Subtitles are fetched and handed to the player as local files, so the
  // player accepts them whatever host they are stored on.
  useEffect(() => {
    let cancelled = false;
    const made: string[] = [];
    Promise.all((block.subtitles || []).map(async (s) => {
      const url = await resolveUrl(s.src, s.storage_path);
      if (!url) return null;
      const res = await fetch(url);
      if (!res.ok) return null;
      const local = URL.createObjectURL(new Blob([await res.text()], { type: "text/vtt" }));
      made.push(local);
      return { lang: s.lang, label: s.label || s.lang, url: local };
    })).then((list) => { if (!cancelled) setTracks(list.filter((t): t is Track => !!t)); })
      .catch(() => undefined);
    return () => { cancelled = true; made.forEach((u) => URL.revokeObjectURL(u)); };
  }, [block.subtitles]);

  if (failed) {
    return <div className="my-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">The video could not be loaded. Reload the page, and tell your project manager if it still does not play.</div>;
  }
  if (!src) {
    return <div className="my-4 animate-pulse rounded-xl bg-gray-100" style={{ aspectRatio: "16 / 9" }} aria-label="Loading video" />;
  }
  const downloadUrl = `${src}${src.includes("?") ? "&" : "?"}download=`;
  return (
    <figure className="my-4">
      <video
        key={src}
        controls
        playsInline
        preload="metadata"
        poster={block.poster}
        controlsList={block.download ? undefined : "nodownload"}
        className="w-full rounded-xl bg-black"
        style={{ aspectRatio: "16 / 9" }}
        onError={() => setFailed(true)}
      >
        <source src={src} type="video/mp4" />
        {tracks.map((t, i) => <track key={t.url} kind="subtitles" srcLang={t.lang} label={t.label} src={t.url} default={i === 0} />)}
      </video>
      {(block.title || block.download) && (
        <figcaption className="mt-2 flex items-center justify-between gap-3 text-xs text-gray-500">
          <span>{block.title}</span>
          {block.download && <a href={downloadUrl} className="font-semibold text-teal-700 hover:underline">Download the video</a>}
        </figcaption>
      )}
    </figure>
  );
}
