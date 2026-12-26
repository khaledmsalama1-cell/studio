import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { frameLayout, headlineType, sceneDir, sceneGround, sceneLayout, textDir } from "@studio/layout.mjs";
import type { Colors, Fonts, Scene } from "@/shared/api/types";

// Loads a brand's Google Fonts once per family so previews show the real typefaces.
const loaded = new Set<string>();
export function useBrandFonts(fonts?: Fonts) {
  useEffect(() => {
    for (const f of [fonts?.display, fonts?.body]) {
      if (!f?.family || f.google === false || loaded.has(f.family)) continue;
      loaded.add(f.family);
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `https://fonts.googleapis.com/css2?family=${f.family.replace(/ /g, "+")}:wght@400;500;600;700;800&display=swap`;
      document.head.appendChild(link);
    }
  }, [fonts?.display?.family, fonts?.body?.family]);
}

/** Renders children at a fixed design size (e.g. 1080×1920) scaled to the container width. Inside, var(--px) is one screen pixel */
export function Stage({ width, height, children, className = "" }: { width: number; height: number; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.2);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={ref} className={`relative w-full overflow-hidden ${className}`} style={{ aspectRatio: `${width} / ${height}` }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width, height, transform: `scale(${scale})`, "--px": `${1 / (scale || 1)}px` } as CSSProperties}>
        {children}
      </div>
    </div>
  );
}

/** Where a scene's words are: a field, or one line of its list */
export type SceneField = "kicker" | "value" | "text" | "sub" | "author" | "button" | `items.${number}`;
/** Draws one piece of text. `accent` is the colour *marked* words take, or null where marks don't count */
export type DrawText = (field: SceneField, value: string, accent: string | null) => ReactNode;

const drawPlain: DrawText = (_, value, accent) =>
  accent === null
    ? value
    : value.split(/(\*[^*]+\*)/).map((part, i) =>
        part.length > 2 && part.startsWith("*") && part.endsWith("*") ? (
          <span key={i} style={{ color: accent }}>
            {part.slice(1, -1)}
          </span>
        ) : (
          part
        )
      );

/** The caption on screen: a few words of the voiceover, one of them being said */
export type Caption = { words: string[]; on: number };

/**
 * A scene drawn the way the HyperFrames template draws it (same paddings, sizes and colour rules),
 * so editing in the UI looks like the render. The editor passes `draw` to make the words editable,
 * and `open` for fields to show although they're empty.
 */
export function SceneFrame({
  scene,
  colors,
  fonts,
  width,
  height,
  logo,
  logoOnDark,
  handle,
  brandName,
  index,
  total,
  isStatic,
  captions,
  caption,
  captionTop,
  mediaUrl,
  draw = drawPlain,
  open,
}: {
  scene: Scene;
  colors: Colors;
  fonts?: Fonts;
  width: number;
  height: number;
  logo?: string | null;
  /** The logo made for the brand's primary colour, if it has one */
  logoOnDark?: string | null;
  handle?: string;
  brandName?: string;
  index: number;
  total: number;
  isStatic: boolean;
  /** Keep room for captions */
  captions?: boolean;
  /** The words to show there; left out, the scene's first ones */
  caption?: Caption | null;
  captionTop?: number;
  mediaUrl?: string | null;
  draw?: DrawText;
  open?: SceneField[];
}) {
  useBrandFonts(fonts);
  const c = { primary: "#111", secondary: "#eee", accent: "#e4572e", background: "#fff", ink: "#111", muted: "#666", ...colors };
  const t = scene.type;
  const bgKey = sceneGround(scene);
  const closing = (bgKey === "primary" && logoOnDark) || logo;
  const bg = { primary: c.primary, secondary: c.secondary, accent: c.accent, bg: c.background }[bgKey];
  const fg = bgKey === "primary" ? c.secondary : c.ink;
  const accent = bgKey === "accent" ? c.primary : c.accent;
  const layout = sceneLayout({ width, height, isStatic, captionTop });
  const { scale, w, h, pad, cap, headline } = layout;
  const [pt, pr, pb, pl] = pad;
  const dir = sceneDir(scene);
  const frame = t === "media" && scene.frame ? frameLayout(layout, scene.frame, dir) : null;
  const full = t === "media" && !frame;
  const withCaptions = !!captions;
  const display = { fontFamily: `"${fonts?.display?.family || "Inter"}", system-ui, sans-serif`, fontWeight: fonts?.display?.weight || 800, ...headlineType(dir) };
  const tight = (spacing: string) => (dir === "rtl" ? "0" : spacing);
  const center = t === "cta" || t === "quote" || (frame ? h >= w : scene.align === "center");
  const showBug = isStatic && t !== "cta";
  const isVideo = /\.(mp4|mov|webm)$/i.test(scene.src || "");
  const shows = (field: "kicker" | "sub" | "author" | "button") => !!scene[field] || !!open?.includes(field);
  const say = !captions || caption === null ? null : caption || { words: (scene.say || "").split(/\s+/).filter(Boolean).slice(0, 3), on: 1 };

  return (
    <div dir={dir} style={{ width: w, height: h, zoom: scale, position: "relative", overflow: "hidden", background: full ? "#3a3f4d" : bg, color: full ? "#fff" : fg, fontFamily: `"${fonts?.body?.family || "Inter"}", system-ui, sans-serif` }}>
      {t === "media" && <div style={{ position: "absolute", ...(frame ? { left: frame.left, top: frame.top, width: frame.width, height: frame.height, borderRadius: `${frame.radius}px ${frame.radius}px 0 0`, overflow: "hidden", background: scene.src ? undefined : "#3a3f4d" } : { inset: 0 }) }}>
      {mediaUrl && (isVideo ? <video src={`${mediaUrl}#t=${scene.trim || 0}`} muted playsInline style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : <img src={mediaUrl} alt="" draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />)}
      {!mediaUrl && scene.src && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#888", fontSize: 54 }}>{scene.src.split("/").pop()}</div>}
      {/* A place for a picture nobody has chosen yet */}
      {!scene.src && (
        <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", left: "50%", top: "42%", width: 324, opacity: 0.4, transform: "translate(-50%, -50%)", pointerEvents: "none" }}>
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <circle cx="8.5" cy="9.5" r="1.75" />
          <path d="m4 18 5-5 3.5 3.5L15.5 13 20 17.5" />
        </svg>
      )}
      </div>}
      {full && <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: withCaptions ? "linear-gradient(to top, rgba(0,0,0,.72), rgba(0,0,0,.55) 62%, rgba(0,0,0,0) 90%)" : "linear-gradient(to top, rgba(0,0,0,.72), rgba(0,0,0,0) 55%)" }} />}
      {showBug && (
        <div style={{ position: "absolute", top: 110, insetInlineStart: pl, display: "flex", alignItems: "center", gap: 20, ...display, fontSize: 34, letterSpacing: 0 }}>
          {logo && <img src={logo} alt="" draggable={false} style={{ width: 64, height: 64, objectFit: "contain" }} />}
          <span>{brandName}</span>
        </div>
      )}
      <div
        className="scene-in"
        style={{
          position: "absolute",
          inset: 0,
          padding: frame ? frame.pad.map((n) => `${n}px`).join(" ") : `${pt}px ${pr}px ${withCaptions ? h - cap.top + (t === "media" ? 40 : 20) : pb}px ${pl}px`,
          display: "flex",
          flexDirection: "column",
          justifyContent: frame ? "center" : full ? "flex-end" : withCaptions ? "flex-start" : "center",
          alignItems: center ? "center" : "flex-start",
          textAlign: center ? "center" : "start",
          gap: frame ? 24 : 40,
        }}
      >
        {t === "cta" && closing && <img src={closing} alt="" draggable={false} style={{ width: 440, height: 220, objectFit: "contain" }} />}
        {t === "point" && shows("kicker") && <div style={{ ...display, fontSize: 64, color: accent, letterSpacing: tight("-0.02em") }}>{draw("kicker", scene.kicker || "", null)}</div>}
        {t === "stat" && <div style={{ ...display, fontSize: 260, lineHeight: 0.9, letterSpacing: tight("-0.05em"), color: accent }}>{draw("value", scene.value || "", null)}</div>}
        {t === "quote" && <div style={{ ...display, fontSize: 260, lineHeight: 0.6, color: accent }}>“</div>}
        <div style={{ ...display, fontSize: t === "list" ? 88 : t === "stat" ? 80 : t === "quote" ? 84 : frame ? frame.headline : t === "media" ? 96 : headline, textWrap: "balance" }}>{draw("text", scene.text || "", accent)}</div>
        {t === "hook" && <div style={{ width: 160, height: 12, borderRadius: 6, background: accent }} />}
        {t === "list" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
            {(scene.items || []).map((it, i) => (
              <div key={i} style={{ display: "flex", gap: 28, alignItems: "baseline", fontSize: 56, lineHeight: 1.2 }}>
                <span style={{ flex: "none", width: 22, height: 22, borderRadius: 11, background: accent, transform: "translateY(-6px)" }} />
                <span>{draw(`items.${i}`, it, accent)}</span>
              </div>
            ))}
          </div>
        )}
        {t !== "list" && t !== "quote" && shows("sub") && <div style={{ fontSize: 48, lineHeight: 1.3, opacity: 0.85 }}>{draw("sub", scene.sub || "", accent)}</div>}
        {t === "quote" && shows("author") && <div style={{ fontSize: 40, opacity: 0.7 }}>— {draw("author", scene.author || "", null)}</div>}
        {t === "cta" && shows("button") && <div style={{ ...display, fontSize: 52, letterSpacing: 0, padding: "32px 64px", borderRadius: 999, background: accent, color: bgKey === "accent" ? c.accent : c.primary }}>{draw("button", scene.button || "", null)}</div>}
        {t === "cta" && handle && <div style={{ fontSize: 44, opacity: 0.8 }}><bdi>{handle}</bdi></div>}
      </div>
      {say && t !== "cta" && (
        <div dir={textDir(scene.say || say.words.join(" "))} style={{ position: "absolute", top: cap.top, left: cap.left, right: cap.right, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 22px", ...display, fontSize: cap.size, lineHeight: dir === "rtl" ? 1.3 : 1.1, letterSpacing: 0, color: "#fff", WebkitTextStroke: "8px #000", paintOrder: "stroke fill", pointerEvents: "none" }}>
          {say.words.map((w, i) => (
            <span key={i} style={{ color: i === say.on ? c.accent : "#fff" }}>
              {w}
            </span>
          ))}
        </div>
      )}
      {isStatic && total > 1 && <div style={{ position: "absolute", bottom: 72, insetInlineEnd: pr, fontSize: 34, opacity: 0.6 }}>{index + 1}/{total}</div>}
    </div>
  );
}
