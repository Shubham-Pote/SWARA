import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import type { Acting } from "../lib/avatarBehavior";
import type { companions } from "../lib/companions";
import riverPortrait from "../assets/akira-riverside-phone.webp";
import riverLandscape from "../assets/akira-riverside-desktop.webp";
import courtyardPortrait from "../assets/maria-courtyard-phone.webp";
import courtyardLandscape from "../assets/maria-courtyard-desktop.webp";

const status = {
  idle: "",
  attentive: "",
  typing: "",
  listening: "Listening",
  thinking: "Thinking",
  responding: "Replying",
  speaking: "Speaking",
};

export function CompanionStage({
  companion,
  children,
  ...acting
}: Acting & {
  companion: (typeof companions)[keyof typeof companions];
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  const latest = useRef(acting);
  latest.current = acting;
  const [view, setView] = useState<"loading" | "model" | "portrait">("loading");
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const room = stage.current!;
    const fitVisibleRoom = () => {
      if (viewport.scale === 1 && innerWidth <= 660)
        room.style.height = `${viewport.height}px`;
      else room.style.removeProperty("height");
    };
    fitVisibleRoom();
    viewport.addEventListener("resize", fitVisibleRoom);
    return () => {
      viewport.removeEventListener("resize", fitVisibleRoom);
      room.style.removeProperty("height");
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const element = host.current!;
    setView("loading");
    import("../lib/avatarScene")
      .then(({ mountAvatar }) =>
        mountAvatar(
          element,
          companion.model,
          () => latest.current,
          controller.signal,
          setView,
        ),
      )
      .catch(() => {
        if (!controller.signal.aborted) setView("portrait");
      });
    return () => controller.abort();
  }, [companion]);
  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".identity", { opacity: .6, y: 7, duration: .26, ease: "power2.out", clearProps: "opacity,transform" });
    });
    return () => media.revert();
  }, { scope: stage });

  const presence = view === "loading" ? "Joining you…" : status[acting.state];
  const isAkira = companion.model === "Akira";
  return (
    <section
      className="stage"
      ref={stage}
      data-model={companion.model}
      data-mode={acting.mode}
      data-state={acting.state}
      data-view={view}
      aria-labelledby="room-title"
    >
      {view !== "model" && (
        <picture>
          <source media="(orientation: portrait)" srcSet={isAkira ? riverPortrait : courtyardPortrait} />
          <img className="fallback" src={isAkira ? riverLandscape : courtyardLandscape} alt="" />
        </picture>
      )}
      <div className="avatar-host" ref={host} aria-hidden="true" />
      <header className="identity">
        <h1 id="room-title"><span>Practice with </span>{companion.name}</h1>
        <p className="presence" role="status">
          {presence && <i aria-hidden="true" />}
          {presence}
        </p>
      </header>
      {children}
    </section>
  );
}
