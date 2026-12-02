import Link from "next/link";
import { BookOpen } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { MarbleDot } from "@/components/ui/MarbleDot";
import { DemoBoard } from "@/components/home/DemoBoard";
import { ModePicker } from "@/components/home/ModePicker";

const PILLARS = [
  {
    n: "01",
    title: "Move in lines",
    body: "Slide one, two or three of your marbles one space, straight along their line or sideways together.",
  },
  {
    n: "02",
    title: "Outnumber to push",
    body: "Two can push one. Three can push one or two. Equal numbers stall, so strength comes from formation.",
  },
  {
    n: "03",
    title: "Six off and it's over",
    body: "Shove six enemy marbles off the rim to win. Your own marbles can never step off.",
  },
];

export default function Home() {
  return (
    <>
      <div className="backdrop" aria-hidden />
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <header className="flex h-20 items-center justify-between">
          <Logo />
          <Link
            href="/learn"
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-white/5 hover:text-fg"
          >
            <BookOpen size={17} /> How to play
          </Link>
        </header>

        <main>
          <section className="grid items-center gap-10 pb-16 pt-4 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pt-10">
            <div className="order-2 lg:order-1">
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface/60 px-3 py-1.5 text-xs font-medium tracking-wide text-muted">
                <MarbleDot color="black" size={12} />
                <MarbleDot color="white" size={12} className="-ml-1.5" />
                A strategy game of pressure &amp; edges
              </p>
              <h1 className="display text-[clamp(2.8rem,6.4vw,5.4rem)] font-medium leading-[0.95]">
                Push them over <em className="text-shimmer font-normal italic">the edge.</em>
              </h1>
              <p className="mt-6 max-w-md text-[1.05rem] leading-relaxed text-muted">
                Fourteen marbles each. One hexagon. Gather your marbles into lines, outnumber the other side, and knock
                six of theirs off the board.
              </p>
              <div className="mt-9 max-w-xl">
                <ModePicker />
              </div>
            </div>

            <div className="order-1 mx-auto w-full max-w-[560px] lg:order-2">
              <DemoBoard />
            </div>
          </section>

          <section aria-label="Rules at a glance" className="grid gap-4 border-t border-line py-14 md:grid-cols-3">
            {PILLARS.map((p) => (
              <article key={p.n} className="rounded-3xl border border-line bg-surface/40 p-6">
                <span className="font-mono text-xs text-ember">{p.n}</span>
                <h2 className="display mt-3 text-2xl font-medium">{p.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{p.body}</p>
              </article>
            ))}
          </section>
        </main>

        <footer className="flex flex-col items-center justify-between gap-3 border-t border-line py-8 text-xs text-faint sm:flex-row">
          <span>Edgefall · built for quick, thoughtful matches.</span>
          <Link href="/learn" className="hover:text-fg">
            Rules &amp; strategy →
          </Link>
        </footer>
      </div>
    </>
  );
}
