import { useEffect, useRef, useState } from "react";

import { ActivityYear, type Activity } from "@/features/activity/year";

import { ContactList } from "./contact";
import {
  adapter,
  email,
  moss,
  name,
  place,
  projects,
  promptrc,
  starters,
  written,
} from "./content";
import { SectionNav } from "./nav";
import {
  Arrow,
  Hindi,
  Section,
  Sketch,
  columns,
  entry,
  inlineLink,
  label,
  meta,
  prose,
  wrap,
} from "./section";
import { startPaper } from "./start-paper";
import { WorkHistory } from "./work";

function Header() {
  const [pastName, setPastName] = useState(false);

  useEffect(() => {
    const inkbox = document.getElementById("inkbox");
    if (!inkbox) return;
    const observer = new IntersectionObserver(
      ([entry]) => setPastName(entry !== undefined && !entry.isIntersecting),
      { rootMargin: "-64px 0px 0px 0px" },
    );
    observer.observe(inkbox);
    return () => observer.disconnect();
  }, []);

  return (
    <header className="veil fixed inset-x-0 top-0 z-6 pt-[env(safe-area-inset-top,0px)] pb-4">
      <div className={wrap}>
        <div className={`h-14 items-center md:h-16 ${columns}`}>
          <div className="flex items-center justify-between gap-4 lg:col-start-2">
            <a
              href="#top"
              className={`hidden font-mono text-label whitespace-nowrap text-ink transition-[opacity,visibility] duration-300 md:block ${pastName ? "" : "invisible opacity-0"}`}
            >
              {name.latin}
            </a>
            <SectionNav />
          </div>
        </div>
      </div>
    </header>
  );
}

function Letterhead() {
  return (
    <section
      id="top"
      className={`relative pt-[calc(78px+env(safe-area-inset-top,0px))] md:pt-[calc(104px+env(safe-area-inset-top,0px))] ${wrap}`}
    >
      <div className={columns}>
        <div className="relative lg:col-start-2">
          <div
            className={`${meta} flex flex-wrap justify-between gap-x-4 border-b border-line pb-3`}
          >
            <span>{place}</span>
            <time dateTime={written.dateTime}>{written.label}</time>
          </div>
          <div id="inkbox" className="@container relative mt-6 w-full md:mt-9">
            <h1 className="penned pt-[0.05em] pl-[0.1em] text-[25.06cqw] leading-[0.92] font-light italic sm:relative sm:top-[0.02em] sm:text-[16.06cqw] sm:whitespace-nowrap">
              {name.latin}
            </h1>
            <Hindi className="penned relative top-[0.2em] block pl-[0.07em] text-[8.5cqw] leading-[1.2] sm:top-[0.18em] sm:text-[4.82cqw]">
              {name.devanagari}
            </Hindi>
          </div>
          <a
            href={`mailto:${email}`}
            className={`${inlineLink} mt-3 inline-block font-mono text-label min-[390px]:absolute min-[390px]:right-0 min-[390px]:bottom-0 md:text-meta`}
          >
            {email}
          </a>
        </div>
      </div>
    </section>
  );
}

function ProjectLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className={inlineLink}>
      {children}
    </a>
  );
}

function Projects() {
  return (
    <>
      <ul>
        {projects.map((project) => (
          <li key={project.name} className={entry}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="text-title">
                <ProjectLink href={project.href}>{project.name}</ProjectLink>
              </h3>
              {"source" in project && (
                <a
                  href={project.source}
                  target="_blank"
                  rel="noopener"
                  aria-label={`Source for ${project.name}`}
                  className={`${label} ${inlineLink} py-1 whitespace-nowrap`}
                >
                  Source
                  <Arrow glyph="↗" />
                </a>
              )}
            </div>
            <p className="mt-3 text-pretty">{project.description}</p>
            {"quote" in project && (
              <blockquote className="mt-4 border-l-2 border-accent pl-4 text-title text-balance italic">
                {project.quote}
              </blockquote>
            )}
          </li>
        ))}
      </ul>
      <div className={`${prose} border-t border-line pt-6 text-[1.0625rem] md:text-[1.125rem]`}>
        <p>
          I wanted a quiet meditation timer for my phone, so I’m making{" "}
          <ProjectLink href={moss}>Moss</ProjectLink> for iOS and Android.
        </p>
        <p>
          I save prompts I want to use again in{" "}
          <ProjectLink href={promptrc.href}>promptrc</ProjectLink>. It’s a{" "}
          <ProjectLink href={promptrc.source}>keyboard-driven app</ProjectLink> that keeps them on
          my machine.
        </p>
        <p>
          There wasn’t a{" "}
          <ProjectLink href={adapter.href}>Cloudflare KV adapter for cachified</ProjectLink>, so I{" "}
          <ProjectLink href={adapter.source}>wrote one</ProjectLink>. It’s the one listed in the
          project’s README.
        </p>
        <p>
          I keep starter repos for{" "}
          {starters.map((starter, index) => (
            <span key={starter.href}>
              {index > 0 && (index === starters.length - 1 ? " and " : ", ")}
              <ProjectLink href={starter.href}>{starter.name}</ProjectLink>
            </span>
          ))}
          .
        </p>
      </div>
    </>
  );
}

function SignOff() {
  return (
    <div className="mt-9">
      <p className="text-title font-light italic">Yours,</p>
      <p>
        <span className="sr-only">Adi</span>
        <Sketch name="signature" className="w-40 md:w-48" />
      </p>
    </div>
  );
}

function Footer() {
  return (
    <footer className={`pt-6 pb-[calc(40px+env(safe-area-inset-bottom,0px))] ${wrap}`}>
      <div className={columns}>
        <div className="border-t border-line pt-6 lg:col-start-2">
          <p className="max-w-[60ch] text-note text-pretty">
            The pen writes my name twice. For{" "}
            <Hindi className="text-[1.1em]">{name.devanagari}</Hindi>, I had it draw the letters
            first and the line across the top last.
          </p>
          <p className={`${label} mt-5 flex flex-wrap justify-between gap-x-8 gap-y-3`}>
            <span className="text-balance">Set in Newsreader, Geist Mono and Tiro Devanagari</span>
            <a href="#top" className={`${inlineLink} whitespace-nowrap`}>
              Back to the top
              <Arrow glyph="↑" />
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

function Pen() {
  return (
    <svg
      id="nib"
      viewBox="0 0 120 120"
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-7 size-[120px]"
    >
      <defs>
        <filter id="nibShadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="2" dy="4" stdDeviation="2.5" floodColor="#17161c" floodOpacity=".35" />
        </filter>
      </defs>
      <g filter="url(#nibShadow)">
        <path d="M46.5 82.1 L38.7 74.3 L108.2 8.1 L113.8 13.9 Z" fill="#2a2320" />
        <path d="M42.5 77 L109 11" stroke="#6a584c" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M41 88.1 L32.6 79.5 L38.4 73.9 L46.8 82.5 Z" fill="#b9b2a6" />
        <path d="M4 116 L31 101 L40 94 L30 84 L21 91 Z" fill="#d8c38a" />
        <path d="M4 116 L24 96.4" stroke="#6b5a2e" strokeWidth="1" strokeLinecap="round" />
        <circle cx="25.5" cy="94.5" r="1.8" fill="#6b5a2e" />
      </g>
    </svg>
  );
}

export function PaperPage({ activity }: { activity: Activity | null }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current) return;
    return startPaper(rootRef.current);
  }, []);

  return (
    <div ref={rootRef} data-state="boot">
      <canvas id="scene" aria-hidden="true" className="fixed inset-0 z-0 block size-full" />
      <Header />
      <Pen />

      <main className="relative z-2 overflow-x-clip">
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${wrap}`}>
          <div className="relative h-full">
            <div className="absolute inset-y-0 -left-5 w-px bg-accent/40 lg:left-36" />
          </div>
        </div>

        <Letterhead />
        <Section
          id="about"
          heading={
            <>
              Hi, I’m <em>Adi.</em>
            </>
          }
          sketch="sydney"
        >
          <div className={prose}>
            <p>
              I’m a product engineer at Airwallex in Sydney. I work on our web and mobile apps and
              the services behind them. I enjoy looking after a product as much as I enjoy building
              it.
            </p>
            <p>
              When a new AI model comes out, I usually try it on one of the tools I’ve built for
              myself. I use them every day, so there’s always something I’ve been meaning to change.
            </p>
          </div>
        </Section>
        <Section id="work" heading="Looking after other people’s money" sketch="payments">
          <WorkHistory />
          <p className="text-note text-pretty text-mute">
            I studied software engineering at UNSW from 2014 to 2017.
          </p>
        </Section>
        <Section
          id="projects"
          heading="Things I use myself"
          sketch="laptop"
          below={activity && <ActivityYear {...activity} />}
        >
          <Projects />
        </Section>
        <Section
          id="contact"
          heading={
            <>
              Write <em>back.</em>
            </>
          }
          sketch="plane"
        >
          <p className="text-pretty">
            I’d love to hear what you’re building. If you’ve used something of mine, tell me what
            you’d change.
          </p>
          <ContactList />
          <SignOff />
        </Section>
        <Section id="ps" heading={<em>P.S.</em>} sketch="park">
          <div className={prose}>
            <p>
              I spend a lot of time walking in the park or getting lost in a long single-player
              game. My favourites are <cite>The Witcher 3</cite>, <cite>Red Dead Redemption 2</cite>{" "}
              and <cite>God of War</cite>.
            </p>
            <p>
              If you’re after an anime recommendation, I’d go with <cite>Vinland Saga</cite> or{" "}
              <cite>Attack on Titan</cite>. What should I watch next?
            </p>
          </div>
        </Section>
        <Footer />
      </main>
    </div>
  );
}
