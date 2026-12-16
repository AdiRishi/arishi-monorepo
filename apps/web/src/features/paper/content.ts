export const sections = {
  about: { name: "About", hindi: "परिचय" },
  work: { name: "Work", hindi: "कार्य" },
  projects: { name: "Projects", hindi: "रचना" },
  contact: { name: "Contact", hindi: "संपर्क" },
  ps: { name: "P.S.", hindi: "पुनश्च" },
} as const;

export const name = { latin: "Adishwar Rishi", devanagari: "आदीश्वर ऋषि" } as const;

export const place = "Sydney, Australia";

/** When the letter was last rewritten. Change it with the copy. */
export const written = { dateTime: "2026-12", label: "December 2026" } as const;

export const email = "adishwar.rishi@gmail.com";

export const profiles = [
  { name: "GitHub", href: "https://github.com/AdiRishi" },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/adishwar-rishi-8a832498" },
  { name: "X", href: "https://x.com/AdishwarR" },
] as const;

export const employers = [
  {
    company: "Airwallex",
    href: "https://www.airwallex.com",
    dateTime: "2024",
    when: "2024 to now",
    role: "Senior Software Engineer",
    story: [
      "I work on Yield, which lets businesses invest spare cash in money market funds and withdraw it when they need it. I started on the cards team, working on card issuing and spend management.",
      "I also set up coding agents in our codebases and build tools for the engineers who use them.",
    ],
  },
  {
    company: "Freelancer.com",
    href: "https://www.freelancer.com",
    dateTime: "2016",
    when: "2016 to 2024",
    role: "Intern to tech lead",
    story: [
      "I joined as an intern and stayed eight years. In 2019 I became tech lead for Escrow.com, where we held the buyer’s money until the seller delivered. I looked after the backend, the React app and the AWS infrastructure.",
      "Earlier, I rebuilt our escalation system. For eight months I managed ten engineers across two regions and took the first call when production broke.",
    ],
  },
] as const;

export const projects = [
  {
    name: "Turborepo remote cache",
    href: "https://turborepo-remote-cache.dev",
    source: "https://github.com/AdiRishi/turborepo-remote-cache",
    description:
      "I use this on every project, including this site. If my laptop has already built something, the CI server can reuse the result. You run the cache yourself and keep the files in your own storage.",
  },
  {
    name: "RenderMD",
    href: "https://www.render-md.com",
    source: "https://github.com/AdiRishi/render-md",
    description:
      "I built this because I disliked every result for “render markdown online”. Paste Markdown or a GitHub link to read it with typeset maths, diagrams and highlighted code. Your documents stay in the browser.",
  },
  {
    name: "dotagents",
    href: "https://github.com/AdiRishi/dotagents",
    description:
      "These are the instructions I give Claude Code, Codex and Cursor. Here’s what I tell them about duplicate code.",
    quote: "Prefer three similar lines over a premature abstraction.",
  },
] as const;

export const moss = "https://github.com/AdiRishi/moss-meditation";
export const promptrc = {
  href: "https://promptrc.app",
  source: "https://github.com/AdiRishi/promptrc",
} as const;
export const adapter = {
  href: "https://www.npmjs.com/package/cachified-adapter-cloudflare-kv",
  source: "https://github.com/AdiRishi/cachified-adapter-cloudflare-kv",
} as const;

export const starters = [
  {
    name: "a Cloudflare application platform",
    href: "https://github.com/AdiRishi/application-platform-starter",
  },
  { name: "Electron with Effect", href: "https://github.com/AdiRishi/electron-effect-starter" },
  { name: "Expo with Uniwind", href: "https://github.com/AdiRishi/expo-uniwind-starter" },
  { name: "TanStack Start", href: "https://github.com/AdiRishi/tanstack-start-starter" },
  {
    name: "TanStack Start with SpacetimeDB",
    href: "https://github.com/AdiRishi/tanstack-spacetimedb-starter",
  },
] as const;
