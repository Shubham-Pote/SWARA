import { useEffect, useRef, useState } from "react";
import { WorkspaceIcon } from "./WorkspaceIcon";
import type { Language } from "../lib/companion";
import rooftop from "../assets/terrace-night-sky.webp";
import paper from "../assets/terrace-sky-lantern.webp";
import foliage from "../assets/terrace-foreground.webp";
import type { TerraceScene } from "../lib/weeklyTerraceScene";
import "./weekly-terrace.css";

const lanterns = [
  { x: .58, y: .65, width: .19, maxWidth: 116 },
  { x: .75, y: .46, width: .137, maxWidth: 84 },
  { x: .89, y: .30, width: .092, maxWidth: 54 },
];

export function WeeklyTerrace({ language, practicedDays, streak, bestStreak }: {
  language: Language;
  practicedDays: number;
  streak: number;
  bestStreak: number;
}) {
  const art = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLDivElement>(null);
  const scene = useRef<TerraceScene | null>(null);
  const [animated, setAnimated] = useState(false);
  const days = useRef(practicedDays);
  const remainingDays = Math.max(0, lanterns.length - practicedDays);

  useEffect(() => {
    days.current = practicedDays;
    scene.current?.setProgress(practicedDays);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = count.current?.animate(
      [{ opacity: .72, transform: "translateY(3px)" }, { opacity: 1, transform: "translateY(0)" }],
      { duration: 340, easing: "ease-out" },
    );
    return () => animation?.cancel();
  }, [practicedDays]);

  useEffect(() => {
    if (!art.current) return;
    const host = art.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    let visible = false;
    let loading = false;
    let rendererLost = false;

    async function sync() {
      if (rendererLost || controller.signal.aborted) return;
      const playing = visible && !reduced.matches && !document.hidden;
      if (scene.current) {
        scene.current.setPlaying(playing);
        setAnimated(!reduced.matches);
        return;
      }
      if (loading || !playing) return;
      loading = true;
      try {
        const { mountTerrace } = await import("../lib/weeklyTerraceScene");
        if (controller.signal.aborted) return;
        const mounted = await mountTerrace(host, { rooftop, paper, foliage, lanterns }, days.current, controller.signal, () => {
          rendererLost = true;
          setAnimated(false);
        });
        if (!mounted) return;
        if (controller.signal.aborted) {
          mounted.destroy();
          return;
        }
        scene.current = mounted;
        mounted.setProgress(days.current);
        void sync();
      } catch {
        if (!controller.signal.aborted) setAnimated(false);
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      void sync();
    });
    observer.observe(host);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      controller.abort();
      observer.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  return <div className="weekly-terrace" data-language={language}>
    <div className="weekly-terrace-art" aria-hidden="true">
      <div className="weekly-terrace-still" hidden={animated}>
        <img className="weekly-terrace-rooftop" src={rooftop} alt="" />
        {lanterns.map(({ x, y, width, maxWidth }, i) => <div className="weekly-terrace-lantern"
          data-lit={practicedDays > i} key={x} style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `min(${width * 100}%, ${maxWidth}px)` }}>
          <img src={paper} alt="" />
        </div>)}
        <img className="weekly-terrace-foliage" src={foliage} alt="" />
      </div>
      <div className="weekly-terrace-canvas" ref={art} style={{ visibility: animated ? "visible" : "hidden" }} />
    </div>
    <div className="weekly-terrace-copy">
      <h2 id="rhythm-title">This week</h2>
      <div className="weekly-terrace-progress">
        <div ref={count}>
          <p><strong>{practicedDays > lanterns.length ? practicedDays : `${practicedDays} of ${lanterns.length}`} <span>practice days</span></strong></p>
          <p>{remainingDays === 0 ? "Weekly goal reached" : practicedDays === 0 ? "Each practice day counts once"
            : `${remainingDays} ${remainingDays === 1 ? "day" : "days"} to go`}</p>
        </div>
      </div>
      <p className="weekly-terrace-streak"><WorkspaceIcon name="streak" size={15} />{streak ? `${streak}-day streak` : bestStreak ? "No active streak" : "Your first practice day starts a streak"}</p>
    </div>
  </div>;
}
