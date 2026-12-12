import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUp, AudioLines, RotateCcw } from "lucide-react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { accountPath, accountPaths, pagePaths } from "../lib/navigation";
import akira from "../assets/first-light-akira.webp";
import maria from "../assets/first-light-maria.webp";
import book from "../assets/first-light-book.webp";
import journal from "../assets/first-light-journal.webp";
import terrace from "../assets/first-light-terrace.webp";
import "./landing.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const chapters = ["Welcome", "Conversation", "Reading Desk", "Notebook", "Weekly terrace"];
const last = chapters.length - 1;

export function LandingPage() {
  const root = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [gloss, setGloss] = useState(false);

  function visit(index: number) {
    const page = root.current!;
    const scene = page.querySelectorAll("section")[index];
    if (!scene) return;
    if (!page.classList.contains("cinematic")) {
      scene.scrollIntoView();
      return;
    }
    const top = ((page.offsetHeight - innerHeight) * index) / last;
    window.scrollTo({ top, behavior: Math.abs(index - current) === 1 ? "smooth" : "instant" });
  }

  useGSAP(
    () => {
      const page = root.current!;
      const scenes = Array.from(page.querySelectorAll("section"));
      const media = gsap.matchMedia();
      let chapter = 0;
      media.add(
        {
          motion: "(prefers-reduced-motion: no-preference) and (min-height: 600px) and (min-width: 340px)",
          portrait: "(max-aspect-ratio: 5/4)",
          all: "all",
        },
        (context) => {
          if (!context.conditions?.motion) {
            if (chapter) scenes[chapter]?.scrollIntoView();
            const track = () => {
              chapter = Math.max(
                0,
                scenes.findLastIndex((s) => s.getBoundingClientRect().top <= innerHeight / 2),
              );
              setCurrent(chapter);
            };
            track();
            window.addEventListener("scroll", track, { passive: true });
            return () => window.removeEventListener("scroll", track);
          }
          const portrait = context.conditions.portrait;
          page.classList.add("cinematic");
          const select = gsap.utils.selector(page);
          // ScrollTrigger restores the old pixel offset during a media refresh.
          const resume = chapter;
          const restore = resume
            ? requestAnimationFrame(() => {
                window.scrollTo(0, ((page.offsetHeight - innerHeight) * resume) / last);
              })
            : 0;
          let active = -1;
          // Each chapter occupies one timeline unit. Keep the last lantern at exactly four.
          const story = gsap.timeline({
            defaults: { ease: "power2.inOut" },
            scrollTrigger: { trigger: page, start: "top top", end: "bottom bottom", scrub: 0.42 },
            onUpdate() {
              const index = Math.round(this.time());
              if (index === active) return;
              chapter = active = index;
              scenes.forEach((scene, i) => {
                scene.inert = i !== active;
              });
              setCurrent(index);
            },
          });
          scenes.forEach((scene, i) => {
            scene.inert = i !== 0;
            const image = scene.querySelector("img")!;
            const copy = scene.querySelector(".lp-copy")!;
            if (i) {
              story
                .fromTo(scene, { visibility: "hidden" }, { visibility: "visible", duration: 0 }, i - 0.84)
                .fromTo(copy, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power2.out" }, i - 0.52);
            }
            story.fromTo(
              image,
              { scale: i ? 1.045 : 1 },
              { scale: i ? 1 : 1.045, duration: i === last ? 0.83 : 1.22, ease: "sine.inOut" },
              i ? i - 0.83 : 0,
            );
            if (i !== last) {
              story.to(copy, { opacity: 0, duration: 0.235 }, i + 0.255).set(scene, { visibility: "hidden" }, i + 0.85);
            }
          });
          story
            .fromTo(
              select(".lp-sun"),
              { xPercent: -20, opacity: 0 },
              { xPercent: 20, opacity: 0.7, duration: 0.38 },
              0.65,
            )
            .to(select(".lp-sun"), { xPercent: 45, opacity: 0, duration: 0.38 }, 1.03);
          const vinyl = portrait ? "24% 40%" : "28% 69%";
          const glow = portrait ? "52% 65%" : "73% 49%";
          story
            .fromTo(
              select(".lp-disc"),
              { scale: 0, rotation: -80, autoAlpha: 0 },
              { scale: 2, rotation: 55, autoAlpha: 1, duration: 0.46 },
              0.185,
            )
            .fromTo(
              scenes[1]!,
              { clipPath: `circle(0vmax at ${vinyl})` },
              { clipPath: `circle(110vmax at ${vinyl})`, duration: 0.54 },
              0.245,
            )
            .set(select(".lp-disc"), { autoAlpha: 0 }, 0.82)
            .fromTo(scenes[2]!, { yPercent: 108, rotationX: 14 }, { yPercent: 0, rotationX: 0, duration: 0.62 }, 1.19)
            .fromTo(
              scenes[3]!,
              { clipPath: "inset(0 0 0 100%)" },
              { clipPath: "inset(0 0 0 0%)", duration: 0.56 },
              2.22,
            )
            .fromTo(select(".lp-leaf"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.135 }, 2.2)
            .fromTo(select(".lp-leaf"), { rotationY: 0 }, { rotationY: -180, ease: "sine.inOut", duration: 0.56 }, 2.22)
            .to(select(".lp-leaf"), { autoAlpha: 0, duration: 0.14 }, 2.655)
            .fromTo(
              scenes[4]!,
              { clipPath: `circle(0vmax at ${glow})` },
              { clipPath: `circle(99vmax at ${glow})`, duration: 0.58 },
              3.21,
            )
            .fromTo(
              select(".lp-lamp"),
              { y: "38vh", rotation: 12, opacity: 0 },
              { y: 0, rotation: -4, opacity: 1, stagger: 0.105, duration: 0.28, ease: "power2.out" },
              3.51,
            );
          return () => {
            cancelAnimationFrame(restore);
            scenes.forEach((scene) => {
              scene.inert = false;
            });
            page.classList.remove("cinematic");
          };
        },
      );
      return () => media.revert();
    },
    { scope: root },
  );

  useLayoutEffect(() => {
    if (typeof history.state?.landingY === "number") window.scrollTo(0, history.state.landingY);
    else if (location.hash === "#practice") visit(1);
    function remember() {
      history.replaceState({ ...history.state, landingY: window.scrollY }, "");
    }
    window.addEventListener("pagehide", remember);
    window.addEventListener("scrollend", remember);
    return () => {
      window.removeEventListener("pagehide", remember);
      window.removeEventListener("scrollend", remember);
    };
  }, []);

  return (
    <main
      className="landing"
      ref={root}
      onKeyDown={(event) => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.key === "ArrowRight") visit(current + 1);
        if (event.key === "ArrowLeft") visit(current - 1);
      }}
    >
      <header>
        <button className="lp-logo" onClick={() => visit(0)} aria-label="SWARA home">
          <AudioLines aria-hidden="true" />
          SWARA
        </button>
        <a className="lp-signin" href={accountPaths.signIn}>
          Sign in
        </a>
      </header>
      <div className="lp-screen">
        <section className="lp-intro">
          <div className="lp-art">
            <img src={akira} alt="Akira turns from her book beside a river in Tokyo." fetchPriority="high" />
          </div>
          <div className="lp-copy">
            <h1>
              A language
              <br />
              <i>comes alive.</i>
            </h1>
            <p>Practice Japanese with Akira and Spanish with María, your AI conversation partners.</p>
            <button className="lp-cta" onClick={() => visit(last)}>
              Start learning <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </section>
        <div className="lp-disc" aria-hidden="true" />
        <section className="lp-music">
          <div className="lp-art">
            <img src={maria} alt="María offers a record in a Mexico City courtyard." decoding="async" />
            <div className="lp-sun" />
          </div>
          <div className="lp-copy">
            <small>Spanish with María</small>
            <h2 lang="es">
              ¿Qué <i>escuchas?</i>
            </h2>
            <p>What are you listening to?</p>
            <div className="lp-reply">
              <button aria-expanded={answered} aria-controls="lp-answer" onClick={() => setAnswered(!answered)}>
                {answered ? (
                  <>
                    <span lang="es">Una canción.</span> <RotateCcw aria-label="Reset reply" />
                  </>
                ) : (
                  <>
                    Try a reply <ArrowRight aria-hidden="true" />
                  </>
                )}
              </button>
              <div id="lp-answer" aria-live="polite">
                {answered ? (
                  <>
                    A song. María asks <span lang="es">“¿Cuál?”</span> — Which one?
                  </>
                ) : (
                  "Speak or type in the companion room."
                )}
              </div>
            </div>
          </div>
        </section>
        <section className="lp-read" data-lit={gloss}>
          <div className="lp-art">
            <img
              src={book}
              alt="A glowing riverside village rises from Akira’s open book."
              fetchPriority="low"
              decoding="async"
            />
          </div>
          <div className="lp-copy">
            <small>Japanese · Reading Desk</small>
            <h2>Read the scene.</h2>
            <div lang="ja">
              川の向こうに
              <button aria-expanded={gloss} aria-controls="lp-gloss" onClick={() => setGloss(!gloss)}>
                光
              </button>
              が見える。
            </div>
            <p>I can see a light across the river.</p>
            <strong id="lp-gloss" aria-live="polite">
              {gloss ? (
                <>
                  <span lang="ja">ひかり</span> · hikari · light
                </>
              ) : (
                "Tap the blue word"
              )}
            </strong>
          </div>
        </section>
        <section className="lp-write">
          <div className="lp-art">
            <img
              src={journal}
              alt="A train ticket, a record sleeve and an open notebook."
              fetchPriority="low"
              decoding="async"
            />
          </div>
          <div className="lp-copy">
            <small>Your notebook</small>
            <h2>
              Keep a <i>thought.</i>
            </h2>
            <blockquote lang="es">La luz de mi ciudad.</blockquote>
            <p>The light of my city.</p>
            <p>
              Save words from a story.
              <br />
              Write your own lines alongside them.
            </p>
          </div>
        </section>
        <div className="lp-leaf" aria-hidden="true" />
        <section className="lp-roof">
          <div className="lp-art">
            <img
              src={terrace}
              alt="A rooftop garden overlooks the lights of the city."
              fetchPriority="low"
              decoding="async"
            />
          </div>
          <div aria-hidden="true">
            <div className="lp-lamp" />
            <div className="lp-lamp" />
            <div className="lp-lamp" />
          </div>
          <div className="lp-copy">
            <h2>
              Light up <i>your week.</i>
            </h2>
            <p>Each practice day lights a lantern on your dashboard. Aim for three this week.</p>
            <div className="lp-actions">
              <a className="lp-cta" href={accountPath("signUp", pagePaths.japanese)}>
                Japanese with Akira
              </a>
              <a className="lp-cta" href={accountPath("signUp", pagePaths.spanish)}>
                Spanish with María
              </a>
            </div>
          </div>
        </section>
      </div>
      <footer>
        <button onClick={() => visit((current + 1) % chapters.length)}>
          {current === last ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
          {current === last ? "Back to top" : current === 0 ? "Scroll to explore" : chapters[current + 1]}
        </button>
        <nav aria-label="Story chapters">
          {chapters.map((name, i) => (
            <button
              key={name}
              aria-label={name}
              title={name}
              aria-current={current === i ? "step" : undefined}
              onClick={() => visit(i)}
            />
          ))}
        </nav>
      </footer>
    </main>
  );
}
