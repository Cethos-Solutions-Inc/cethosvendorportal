import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CETHOS_LOGO_WHITE_SVG } from "./cethosLogoSvg";

// Narrated lesson video: animated slides driven by a narration track.
// Block shape (stored in cvp_training_lessons.content_blocks):
//   { type: "video", title?, scenes: VideoScene[] }
// The narration audio, captions and cue times are written by the
// training-narrate edge function; until then the video plays silently
// on estimated timing. A scene may also carry presenter_url: a muted clip of
// the presenter, shown bottom right and kept in step with the narration.
// Scene kind "document" shows one or two document images (for example the
// original and our translation) with numbered highlight boxes ("marks") that
// light up in order as the narrator reaches them (mark i follows at[i]).
// Image src must already be a usable URL: LessonBlocks (admin) and
// vendor-get-training-detail (vendor) sign storage_path images first.

export interface VideoSceneItem { b?: string; t: string; you?: boolean }
export interface VideoSceneDoc {
  src?: string;             // signed or public URL (set by the loader)
  storage_path?: string;    // object in the private training-assets-private bucket
  w: number; h: number;     // image size in pixels; marks use the same pixel space
  label?: string;           // caption under the image, e.g. "Original (personal details blurred)"
}
export interface VideoSceneMark { doc?: number; box: [number, number, number, number]; label?: string }
export interface VideoScene {
  kind: "title" | "flow" | "quote" | "grid" | "cards" | "checklist" | "document";
  k?: string;               // small heading above the slide
  h?: string;               // slide headline
  p?: string;               // supporting line
  quote?: string;           // kind "quote"; wrap the emphasised words in *asterisks*
  items?: VideoSceneItem[]; // bullets, boxes, steps or cards
  docs?: VideoSceneDoc[];   // kind "document": one or two images
  marks?: VideoSceneMark[]; // kind "document": highlight boxes, lit in order by at[]
  at?: number[];            // sentence index at which item i lights up
  script: string;           // narration text
  audio_url?: string;
  duration?: number;
  captions?: [number, string][];
  cue_times?: number[];
  presenter_url?: string;   // optional presenter clip (MP4, lip-synced to this scene's narration)
}
export interface VideoBlockData { type: "video"; title?: string; scenes: VideoScene[] }

const sentences = (s: string) => s.split(/(?<=[.!?])\s+/).filter(Boolean);
const estDuration = (s: string) => Math.max(4, s.split(/\s+/).length / 2.5);
const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

interface Prepared extends VideoScene { dur: number; caps: [number, string][]; cues: number[]; offset: number }

function prepare(scenes: VideoScene[]): Prepared[] {
  let offset = 0;
  return scenes.map((s) => {
    const dur = s.duration && s.duration > 0 ? s.duration : estDuration(s.script);
    let caps = s.captions;
    if (!caps || caps.length === 0) {
      const parts = sentences(s.script);
      const total = parts.reduce((n, x) => n + x.length, 0) || 1;
      let acc = 0;
      caps = parts.map((x) => { const c: [number, string] = [(acc / total) * dur, x]; acc += x.length; return c; });
    }
    const cues = s.cue_times && s.cue_times.length ? s.cue_times : (s.at || []).map((i) => caps![i]?.[0] ?? 0);
    const out: Prepared = { ...s, dur, caps, cues, offset };
    offset += dur;
    return out;
  });
}

function Slide({ s, t }: { s: Prepared; t: number }) {
  const items = s.items || [];
  let lit = -1;
  s.cues.forEach((c, i) => { if (t >= c) lit = i; });
  const hasCues = s.cues.length > 0;
  const state = (i: number) => (!hasCues ? "seen" : i === lit ? "cur" : i < lit ? "seen" : "wait");
  const K = s.k ? <div style={{ fontSize: "2.3cqh", fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "#5FD4EC" }}>{s.k}</div> : null;
  const H = s.h ? <div style={{ fontSize: "5.2cqh", lineHeight: 1.15, fontWeight: 800 }}>{s.h}</div> : null;
  const P = s.p ? <div style={{ fontSize: "3cqh", color: "#D5E3F0", maxWidth: "46ch" }}>{s.p}</div> : null;
  const box = (st: string, you?: boolean): React.CSSProperties => ({
    borderRadius: "1.5cqh", padding: "1.7cqh 2cqh", fontSize: "2.4cqh", fontWeight: 600,
    background: st === "cur" ? "rgba(8,145,178,.4)" : "rgba(255,255,255,.07)",
    border: `1px solid ${st === "cur" ? "#5FD4EC" : "rgba(255,255,255,.18)"}`,
    opacity: st === "wait" ? 0.4 : 1, transition: "opacity .4s, background .4s",
    boxShadow: you ? "0 0 0 .5cqh #5FD4EC inset" : undefined,
  });
  let body: React.ReactNode = null;
  if (s.kind === "document") {
    return <DocumentSlide s={s} lit={hasCues ? lit : (s.marks || []).length - 1} K={K} />;
  }
  if (s.kind === "quote") {
    const parts = (s.quote || "").split("*");
    body = <div style={{ fontSize: "5.8cqh", fontWeight: 800, lineHeight: 1.15 }}>{parts.map((x, i) => (i % 2 ? <span key={i} style={{ color: "#5FD4EC" }}>{x}</span> : <span key={i}>{x}</span>))}</div>;
  } else if (s.kind === "flow") {
    body = (
      <div style={{ display: "flex", alignItems: "center", gap: "2cqh", flexWrap: "wrap" }}>
        {items.map((it, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: "2cqh" }}>
            {i > 0 && <span style={{ fontSize: "4cqh", color: "#5FD4EC" }}>→</span>}
            <div style={{ ...box(it.you ? "cur" : "seen"), fontSize: "2.7cqh" }}>{it.t}{it.b && <div style={{ fontSize: "2.1cqh", fontWeight: 500, color: "#B9CBDC" }}>{it.b}</div>}</div>
          </div>
        ))}
      </div>
    );
  } else if (s.kind === "grid" || s.kind === "cards") {
    const cols = s.kind === "grid" ? 4 : 2;
    body = (
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: "1.6cqh" }}>
        {items.map((it, i) => (
          <div key={i} style={box(state(i), it.you)}>
            {it.b && <div style={{ fontSize: s.kind === "cards" ? "3.3cqh" : "2cqh", color: s.kind === "cards" ? "#fff" : "#5FD4EC", fontWeight: 700 }}>{it.b}</div>}
            <div style={s.kind === "cards" ? { fontSize: "2.3cqh", fontWeight: 500, color: "#C9D8E6" } : undefined}>{it.t}</div>
          </div>
        ))}
      </div>
    );
  } else {
    body = (
      <div style={{ display: "grid", gap: "1.6cqh" }}>
        {items.map((it, i) => (
          <div key={i} style={{ display: "flex", gap: "1.6cqh", alignItems: "center", fontSize: "3cqh", opacity: state(i) === "wait" ? 0.4 : 1, transition: "opacity .4s" }}>
            <span style={{ width: "4.6cqh", height: "4.6cqh", borderRadius: "50%", background: "#0891B2", display: "grid", placeItems: "center", fontSize: "2.4cqh", fontWeight: 700, flex: "none" }}>{s.kind === "checklist" ? "✓" : i + 1}</span>
            <span>{it.t}</span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", inset: 0, padding: "9% 7% 16%", display: "flex", flexDirection: "column", justifyContent: "center", gap: "2.4cqh" }}>
      {K}{H}{body}{P}
    </div>
  );
}

function DocumentSlide({ s, lit, K }: { s: Prepared; lit: number; K: React.ReactNode }) {
  const docs = (s.docs || []).slice(0, 2);
  const marks = s.marks || [];
  const cur = marks[lit];
  return (
    <div style={{ position: "absolute", inset: 0, padding: "4% 4% 15%", display: "flex", flexDirection: "column", gap: "1.6cqh" }}>
      <div style={{ paddingRight: "22%", display: "grid", gap: ".6cqh" }}>{K}{s.h && <div style={{ fontSize: "3.8cqh", fontWeight: 800, lineHeight: 1.15 }}>{s.h}</div>}</div>
      <div style={{ flex: 1, minHeight: 0, display: "flex", gap: "2cqh", justifyContent: "center", paddingRight: s.presenter_url ? "30cqh" : 0 }}>
        {docs.map((d, di) => (
          <div key={di} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: ".8cqh" }}>
            <div style={{ flex: 1, minHeight: 0, width: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ position: "relative", height: "100%", maxWidth: "100%", aspectRatio: `${d.w} / ${d.h}`, background: "#fff", borderRadius: "1cqh", overflow: "hidden", boxShadow: "0 1cqh 3cqh rgba(0,0,0,.35)" }}>
                {d.src
                  ? <img src={d.src} alt={d.label || "Example document"} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "fill" }} />
                  : <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#64748B", fontSize: "2cqh" }}>Loading…</div>}
                {marks.map((m, mi) => {
                  if ((m.doc ?? 0) !== di || mi > lit) return null;
                  const [x0, y0, x1, y1] = m.box;
                  const on = mi === lit;
                  return (
                    <div key={mi} style={{ position: "absolute", left: `${(x0 / d.w) * 100}%`, top: `${(y0 / d.h) * 100}%`, width: `${((x1 - x0) / d.w) * 100}%`, height: `${((y1 - y0) / d.h) * 100}%`, border: `.45cqh solid ${on ? "#06B6D4" : "#0891B2"}`, borderRadius: ".8cqh", background: on ? "rgba(6,182,212,.18)" : "rgba(8,145,178,.08)", boxShadow: on ? "0 0 0 .6cqh rgba(6,182,212,.35)" : undefined, transition: "all .35s" }}>
                      <span style={{ position: "absolute", left: "-2.4cqh", top: "-2.4cqh", width: "3.8cqh", height: "3.8cqh", borderRadius: "50%", background: "#0891B2", color: "#fff", display: "grid", placeItems: "center", fontSize: "2.1cqh", fontWeight: 800 }}>{mi + 1}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            {d.label && <div style={{ fontSize: "1.9cqh", fontWeight: 600, color: "#B9CBDC" }}>{d.label}</div>}
          </div>
        ))}
      </div>
      {cur?.label && (
        <div style={{ position: "absolute", top: "4%", right: "4%", marginTop: "7cqh", maxWidth: "26%", display: "flex", gap: "1cqh", alignItems: "flex-start", background: "rgba(8,145,178,.35)", border: "1px solid #5FD4EC", borderRadius: "1.2cqh", padding: "1.2cqh 1.4cqh", fontSize: "2.2cqh", fontWeight: 700 }}>
          <span style={{ flex: "none", width: "3.4cqh", height: "3.4cqh", borderRadius: "50%", background: "#0891B2", display: "grid", placeItems: "center", fontSize: "1.9cqh" }}>{lit + 1}</span>
          <span>{cur.label}</span>
        </div>
      )}
    </div>
  );
}

export function LessonVideo({ block }: { block: VideoBlockData }) {
  const scenes = useMemo(() => prepare(block.scenes || []), [block.scenes]);
  const total = scenes.reduce((n, s) => n + s.dur, 0);
  const narrated = scenes.length > 0 && scenes.every((s) => !!s.audio_url);
  const [idx, setIdx] = useState(0);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [cc, setCc] = useState(true);
  const [showTranscript, setShowTranscript] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const live = useRef({ idx: 0, t: 0, playing: false, rate: 1, last: 0 });
  live.current.rate = rate;

  // Keep the presenter clip on the same scene, time, speed and play state as the narration.
  const syncPresenter = useCallback((i: number, local: number, play: boolean) => {
    const v = videoRef.current;
    if (!v) return;
    const url = scenes[i]?.presenter_url;
    if (!url) { if (!v.paused) v.pause(); return; }
    if (v.getAttribute("src") !== url) v.src = url;
    v.playbackRate = live.current.rate;
    const end = Number.isFinite(v.duration) ? v.duration : Infinity;
    if (local >= end - 0.15) { if (!v.paused) v.pause(); return; }
    if (!v.seeking && Math.abs(v.currentTime - local) > 0.3) {
      try { v.currentTime = local; } catch { /* metadata not loaded yet; corrected on a later frame */ }
    }
    if (play && v.paused) v.play().catch(() => undefined);
    if (!play && !v.paused) v.pause();
  }, [scenes]);

  const seekTo = useCallback((pos: number, play?: boolean) => {
    const p = Math.max(0, Math.min(total - 0.05, pos));
    let i = scenes.length - 1;
    while (i > 0 && p < scenes[i].offset) i--;
    const local = p - scenes[i].offset;
    live.current.idx = i; live.current.t = local;
    setIdx(i); setT(local);
    const a = audioRef.current;
    if (a && scenes[i].audio_url) {
      if (!a.src.endsWith(scenes[i].audio_url!)) a.src = scenes[i].audio_url!;
      try { a.currentTime = local; } catch { /* metadata not loaded yet; set again on play */ }
      a.playbackRate = live.current.rate;
      const want = play ?? live.current.playing;
      if (want) a.play().catch(() => undefined); else a.pause();
    }
    syncPresenter(i, local, play ?? live.current.playing);
  }, [scenes, total, syncPresenter]);

  useEffect(() => {
    if (!playing) { audioRef.current?.pause(); videoRef.current?.pause(); return; }
    let raf = 0;
    live.current.last = performance.now();
    const tick = (now: number) => {
      const L = live.current;
      const s = scenes[L.idx];
      const a = audioRef.current;
      const dt = (now - L.last) / 1000; L.last = now;
      if (a && s.audio_url && !a.paused && a.readyState >= 2) L.t = a.currentTime; else L.t += dt * L.rate;
      const ended = L.t >= s.dur || (!!a && !!s.audio_url && a.ended);
      if (ended) {
        if (L.idx >= scenes.length - 1) { L.playing = false; setPlaying(false); setT(s.dur); return; }
        seekTo(scenes[L.idx + 1].offset + 0.001, true);
      } else { setT(L.t); syncPresenter(L.idx, L.t, true); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, scenes, seekTo, syncPresenter]);

  useEffect(() => { if (audioRef.current) audioRef.current.playbackRate = rate; }, [rate]);

  if (scenes.length === 0) return null;
  const s = scenes[idx];
  const pos = s.offset + t;
  let caption = "";
  s.caps.forEach(([ct, text]) => { if (t >= ct) caption = text; });

  const toggle = () => {
    const next = !playing;
    live.current.playing = next;
    setPlaying(next);
    if (next) seekTo(pos >= total - 0.2 ? 0 : pos, true);
  };
  const btn: React.CSSProperties = { background: "rgba(255,255,255,.14)", color: "#fff", border: 0, borderRadius: 8, padding: "6px 11px", fontWeight: 700, fontSize: 13, cursor: "pointer" };

  return (
    <div className="my-4">
      <div style={{ position: "relative", aspectRatio: "16 / 9", containerType: "size", background: "linear-gradient(160deg,#0C2340 0%,#103358 100%)", borderRadius: 14, overflow: "hidden", color: "#fff", fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
        <Slide s={s} t={t} />
        <div aria-label="Cethos" role="img" style={{ position: "absolute", top: "4.5%", right: "4%", height: "5.2cqh", aspectRatio: "323.91 / 53.53" }} dangerouslySetInnerHTML={{ __html: CETHOS_LOGO_WHITE_SVG }} />
        {cc && caption && (
          <div style={{ position: "absolute", left: "6%", right: s.presenter_url ? "calc(5% + 30cqh)" : "6%", bottom: "13.5%", textAlign: "center", fontSize: "2.9cqh", fontWeight: 600 }}>
            <span style={{ background: "rgba(5,14,26,.72)", padding: ".5cqh 1.4cqh", borderRadius: ".8cqh", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{caption}</span>
          </div>
        )}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: "linear-gradient(transparent, rgba(3,10,20,.85))" }}>
          <button type="button" onClick={toggle} style={{ ...btn, background: "#0891B2", minWidth: 70 }}>{playing ? "Pause" : pos >= total - 0.2 ? "Replay" : "Play"}</button>
          <input type="range" min={0} max={1000} value={Math.round((pos / total) * 1000)} aria-label="Position in video" onChange={(e) => seekTo((Number(e.target.value) / 1000) * total)} style={{ flex: 1, minWidth: 60, accentColor: "#5FD4EC" }} />
          <span style={{ fontSize: 12.5, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{fmt(pos)} / {fmt(total)}</span>
          <button type="button" style={btn} aria-label="Playback speed" onClick={() => setRate(rate === 1 ? 1.25 : rate === 1.25 ? 1.5 : rate === 1.5 ? 0.75 : 1)}>{rate}x</button>
          <button type="button" style={btn} aria-pressed={cc} onClick={() => setCc(!cc)}>CC</button>
        </div>
        <video
          ref={videoRef}
          muted
          playsInline
          preload="metadata"
          aria-hidden="true"
          src={s.presenter_url || undefined}
          style={{ display: s.presenter_url ? "block" : "none", position: "absolute", right: "3%", bottom: "13%", height: "29cqh", aspectRatio: "1 / 1", objectFit: "cover", borderRadius: "2cqh", border: ".4cqh solid rgba(255,255,255,.85)", boxShadow: "0 1cqh 3cqh rgba(0,0,0,.45)", background: "#0C2340" }}
        />
        <audio ref={audioRef} preload="none" />
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
        <span>{block.title || "Lesson video"} · {fmt(total)}{narrated ? "" : " · narration not generated yet (plays silently)"}</span>
        <button type="button" className="font-semibold text-teal-700 hover:underline" onClick={() => setShowTranscript(!showTranscript)}>{showTranscript ? "Hide transcript" : "Show transcript"}</button>
      </div>
      {showTranscript && (
        <div className="mt-2 rounded-lg border border-gray-200 bg-white p-3 text-sm">
          {scenes.map((sc, i) => sc.caps.map(([ct, text], j) => {
            const at = sc.offset + ct;
            const cur = i === idx && caption === text;
            return (
              <button type="button" key={`${i}-${j}`} onClick={() => seekTo(at + 0.01)} className={`block w-full text-left py-1 pl-2 border-l-2 ${cur ? "border-teal-500 bg-teal-50 text-gray-900" : "border-transparent text-gray-600"}`}>
                <span className="mr-2 text-xs font-bold text-teal-700 tabular-nums">{fmt(at)}</span>{text}
              </button>
            );
          }))}
        </div>
      )}
    </div>
  );
}
