import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { MarbleDot } from "@/components/ui/MarbleDot";
import { Diagram } from "@/components/learn/Diagram";
import { CAPTURES_TO_WIN, QUIET_PLY_LIMIT } from "@/lib/engine";

export const metadata: Metadata = {
  title: "How to play",
  description: "Learn Edgefall in five minutes: moving in lines, pushing, knocking marbles off the edge, and strategy.",
};

const SECTIONS = [
  { id: "goal", title: "The goal" },
  { id: "moving", title: "Moving" },
  { id: "pushing", title: "Pushing" },
  { id: "edge", title: "The edge" },
  { id: "ending", title: "How games end" },
  { id: "strategy", title: "Strategy" },
  { id: "controls", title: "Controls" },
];

function Section({ id, n, title, children }: { id: string; n: number; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-line py-12 first:border-t-0 first:pt-0">
      <p className="font-mono text-xs text-ember">{String(n).padStart(2, "0")}</p>
      <h2 className="display mt-2 text-3xl font-medium sm:text-4xl">{title}</h2>
      <div className="mt-5 space-y-5 text-[1.02rem] leading-relaxed text-muted">{children}</div>
    </section>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

const TIPS = [
  ["Own the centre", "Central marbles can't be pushed off quickly and threaten in every direction."],
  ["Stay connected", "Lines of three are your strongest unit. Isolated marbles are easy targets."],
  ["Respect the rim", "A marble on the edge is one push from gone. Step back before you're outnumbered."],
  ["Count before you commit", "Before attacking, check what's behind the target: a gap or the edge, never your own marble."],
  ["Make double threats", "Set up two pushes at once. Your opponent can only answer one."],
  ["Side-step to defend", "A sideways shift can break up an incoming line before it lines up a push."],
];

export default function LearnPage() {
  return (
    <>
      <div className="backdrop" aria-hidden />
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
        <header className="flex h-20 items-center justify-between">
          <Logo />
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-white/5 hover:text-fg"
          >
            <ArrowLeft size={16} /> Back to play
          </Link>
        </header>

        <div className="pb-10 pt-8 sm:pt-14">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-faint">Rules &amp; strategy</p>
          <h1 className="display mt-3 max-w-3xl text-[clamp(2.6rem,6vw,4.6rem)] font-medium leading-[0.98]">
            Learn Edgefall in <em className="italic text-gold">five minutes.</em>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Two players, fourteen marbles each, one hexagonal board. The rules fit on a card. Mastering them takes
            longer.
          </p>
        </div>

        <div className="grid gap-12 pb-24 lg:grid-cols-[200px_minmax(0,1fr)]">
          <nav aria-label="On this page" className="hidden lg:block">
            <ol className="sticky top-8 space-y-1 text-sm">
              {SECTIONS.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="flex gap-3 rounded-lg px-2 py-1.5 text-muted transition-colors hover:bg-white/5 hover:text-fg"
                  >
                    <span className="font-mono text-xs text-faint">{String(i + 1).padStart(2, "0")}</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="min-w-0">
            <Section id="goal" n={1} title="The goal">
              <p>
                You play <MarbleDot color="black" size={15} className="mx-1 align-[-2px]" />
                <strong className="text-fg">Onyx</strong> or <MarbleDot color="white" size={15} className="mx-1 align-[-2px]" />
                <strong className="text-fg">Pearl</strong>. Players alternate turns, and Onyx moves first. Push{" "}
                <strong className="text-fg">{CAPTURES_TO_WIN}</strong> of your opponent&apos;s marbles off the board and
                you win.
              </p>
            </Section>

            <Section id="moving" n={2} title="Moving">
              <p>
                On your turn, pick <strong className="text-fg">one, two or three</strong> of your marbles that sit next to
                each other in a straight line, then move all of them exactly one space in the same direction.
              </p>
              <Grid>
                <Diagram cells={[[0, 0, "b"], [1, 0, "t"]]} arrows={[[0, 0, 0, "move"]]} caption="A single marble steps to any empty neighbouring cell." />
                <Diagram
                  cells={[[-2, 0, "b"], [-1, 0, "b"], [0, 0, "b"], [1, 0, "t"]]}
                  arrows={[[0, 0, 0, "move"]]}
                  caption="In-line: a line slides forward along its own direction."
                />
                <Diagram
                  cells={[[-1, 0, "b"], [0, 0, "b"], [1, 0, "b"], [-1, 1, "t"], [0, 1, "t"], [1, 1, "t"]]}
                  arrows={[[-1, 0, 5, "move"], [0, 0, 5, "move"], [1, 0, 5, "move"]]}
                  caption="Side-step: the whole line shifts sideways. Every target cell must be empty."
                />
              </Grid>
            </Section>

            <Section id="pushing" n={3} title="Pushing">
              <p>
                Moving in-line into an opponent&apos;s marbles pushes them, but only if you{" "}
                <strong className="text-fg">outnumber</strong> them along that line. Two can push one, three can push one
                or two. You can never push with more than three, and side-steps never push.
              </p>
              <Grid>
                <Diagram
                  cells={[[-2, 0, "b"], [-1, 0, "b"], [0, 0, "w"]]}
                  arrows={[[-1, 0, 0, "push"]]}
                  verdict="legal"
                  caption="Two push one."
                />
                <Diagram
                  radius={3}
                  cells={[[-3, 0, "b"], [-2, 0, "b"], [-1, 0, "b"], [0, 0, "w"], [1, 0, "w"]]}
                  arrows={[[-1, 0, 0, "push"]]}
                  verdict="legal"
                  caption="Three push two."
                />
                <Diagram
                  cells={[[-2, 0, "b"], [-1, 0, "b"], [0, 0, "w"], [1, 0, "w"]]}
                  arrows={[[-1, 0, 0, "push"]]}
                  verdict="illegal"
                  caption="Equal numbers stall. Two can't push two."
                />
                <Diagram
                  cells={[[-2, 0, "b"], [-1, 0, "b"], [0, 0, "w"], [1, 0, "b"]]}
                  arrows={[[-1, 0, 0, "push"]]}
                  verdict="illegal"
                  caption="Blocked: there must be a gap or the edge behind them, not your own marble."
                />
                <Diagram
                  cells={[[-1, 0, "b"], [0, 0, "b"], [0, 1, "w"]]}
                  arrows={[[-1, 0, 5, "move"], [0, 0, 5, "move"]]}
                  verdict="illegal"
                  caption="Side-steps never push. Every target cell must already be empty."
                />
              </Grid>
              <p className="text-sm">
                On the board, <span className="text-glacier">teal arrows</span> are plain moves and{" "}
                <span className="text-ember-soft">orange arrows</span> push. A pulsing ring means the push sends a marble
                off the edge.
              </p>
            </Section>

            <Section id="edge" n={4} title="The edge">
              <p>
                A marble pushed past the rim falls into the gutter and is out of the game. That&apos;s the only way to
                capture. You can&apos;t walk your own marbles off.
              </p>
              <Grid>
                <Diagram
                  edge={0}
                  cells={[[0, 0, "b"], [1, 0, "b"], [2, 0, "x"]]}
                  arrows={[[1, 0, 0, "push"]]}
                  verdict="legal"
                  caption="Pushed off the rim: one captured."
                />
                <Diagram
                  edge={0}
                  cells={[[2, 0, "b"]]}
                  arrows={[[2, 0, 0, "move"]]}
                  verdict="illegal"
                  caption="Your own marbles never leave the board."
                />
              </Grid>
            </Section>

            <Section id="ending" n={5} title="How games end">
              <ul className="space-y-3">
                <li>
                  <strong className="text-fg">Six off:</strong> the first player to push {CAPTURES_TO_WIN} enemy marbles
                  off wins.
                </li>
                <li>
                  <strong className="text-fg">Resignation:</strong> concede at any time. Against the bot, Undo takes a
                  resignation back.
                </li>
                <li>
                  <strong className="text-fg">Draw:</strong> online players can offer and accept a draw. A game is also
                  drawn after {QUIET_PLY_LIMIT} turns in a row with no marble pushed off, which keeps games from stalling
                  forever.
                </li>
              </ul>
            </Section>

            <Section id="strategy" n={6} title="Strategy">
              <div className="grid gap-3 sm:grid-cols-2">
                {TIPS.map(([t, b]) => (
                  <div key={t} className="rounded-2xl border border-line bg-surface/50 p-5">
                    <h3 className="font-semibold text-fg">{t}</h3>
                    <p className="mt-1 text-sm">{b}</p>
                  </div>
                ))}
              </div>
            </Section>

            <Section id="controls" n={7} title="Controls">
              <ul className="space-y-3">
                <li>
                  <strong className="text-fg">Tap or click</strong> your marbles to select up to three in a line. Tap a
                  marble two cells away and the one between is selected too.
                </li>
                <li>
                  <strong className="text-fg">Tap an arrow</strong> to move. Hover or focus an arrow to preview where
                  every marble ends up.
                </li>
                <li>
                  <strong className="text-fg">Keyboard:</strong> Tab to a marble and press Enter to select it, then Q, E,
                  A, D, Z or C to move ↖ ↗ ← → ↙ ↘. Esc clears the selection.
                </li>
                <li>
                  <strong className="text-fg">Settings</strong> (gear icon): switch board theme, sound, cell
                  coordinates and last-move highlights.
                </li>
              </ul>
            </Section>

            <div className="mt-6 flex flex-col items-start gap-4 rounded-3xl border border-line-strong bg-surface/70 p-8 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="display text-2xl font-medium">Ready for a game?</p>
                <p className="text-sm text-muted">Start on Easy. The bot is patient.</p>
              </div>
              <ButtonLink href="/play/bot?level=easy&side=black&layout=classic" variant="primary" size="lg">
                Play the bot
              </ButtonLink>
            </div>
          </article>
        </div>
      </div>
    </>
  );
}
