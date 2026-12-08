import { useEffect, useRef, useState, type MouseEvent } from "react";
import { WorkspaceIcon } from "./WorkspaceIcon";
import { companions } from "../lib/companions";
import { pagePaths } from "../lib/navigation";
import type { Language } from "../lib/companion";
import type { LookoutScene } from "../lib/lookoutScene";
import courtyard from "../assets/lookout-courtyard.webp";
import riverside from "../assets/lookout-riverside.webp";
import "./picker.css";

const destinations = {
  spanish: { image: courtyard, title: "After the rain", language: "Spanish", description: "The kitchen door is open. Join María for a conversation in Spanish." },
  japanese: { image: riverside, title: "The river at dusk", language: "Japanese", description: "Take a seat by the river and practice Japanese with Akira." },
} as const;

export function CompanionSelect({ language, follow }: {
  language: Language;
  follow: (event: MouseEvent<HTMLAnchorElement>, next: Language) => boolean;
}) {
  const [selected, setSelected] = useState<Language>(() => {
    const preview = history.state?.companionPreview;
    return preview === "spanish" || preview === "japanese" ? preview : language;
  });
  const stage = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<LookoutScene | null>(null);
  const [animated, setAnimated] = useState<Language | null>(null);
  const destination = destinations[selected];
  const companion = companions[selected];

  useEffect(() => {
    const world = host.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    let loading = false;
    let failed = false;

    async function sync() {
      if (controller.signal.aborted || failed) return;
      const canAnimate = !reduced.matches;
      if (scene.current) {
        scene.current.setPlaying(canAnimate && !document.hidden);
        setAnimated(canAnimate ? selected : null);
        return;
      }
      if (!canAnimate || document.hidden || loading) return;
      loading = true;
      try {
        const { mountLookout } = await import("../lib/lookoutScene");
        if (controller.signal.aborted) return;
        const painting = world.querySelector<HTMLImageElement>(`[data-destination="${selected}"]`)!;
        const mounted = await mountLookout(world, painting, selected, controller.signal, () => {
          failed = true;
          setAnimated(null);
        });
        if (!mounted) return;
        if (controller.signal.aborted) {
          mounted.destroy();
          return;
        }
        scene.current = mounted;
        void sync();
      } catch {
        failed = true;
        if (!controller.signal.aborted) setAnimated(null);
      }
    }

    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    void sync();
    return () => {
      controller.abort();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      scene.current?.destroy();
      scene.current = null;
      setAnimated(null);
    };
  }, [selected]);

  function preview(next: Language) {
    history.replaceState({ ...history.state, companionPreview: next }, "");
    setSelected(next);
  }

  function enter(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && stage.current) {
      stage.current.dataset.depart = selected;
    }
    follow(event, selected);
  }

  return (
    <section className="picker" ref={stage} data-guide={selected} aria-labelledby="picker-title">
      <div className="lookout-world" ref={host} aria-hidden="true" data-animated={animated === selected}>
        {(["spanish", "japanese"] as const).map(id => (
          <img key={id} className="lookout-painting" data-destination={id} data-current={selected === id}
            src={destinations[id].image} alt="" draggable={false} fetchPriority={id === language ? "high" : "low"} />
        ))}
      </div>
      <div className="lookout-content">
        <header className="lookout-heading">
          <p className="lookout-location">{companion.city} <span aria-hidden="true">·</span> {destination.language}</p>
          <h1 id="picker-title">{destination.title}</h1>
          <p className="lookout-description">{destination.description}</p>
        </header>
        <fieldset className="lookout-destinations">
          <legend>Choose a companion</legend>
          {(["spanish", "japanese"] as const).map(id => (
            <label key={id} data-guide={id}>
              <input type="radio" name="companion-destination" checked={selected === id} onChange={() => preview(id)} />
              <span className="lookout-destination-name">{companions[id].first}</span>
              <span className="lookout-destination-language">{destinations[id].language}</span>
            </label>
          ))}
        </fieldset>
        <a className="lookout-enter" href={pagePaths[selected]} onClick={enter}>
          Meet {companion.first}<WorkspaceIcon name="arrow" size={20} />
        </a>
      </div>
    </section>
  );
}
