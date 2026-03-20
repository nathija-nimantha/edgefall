"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ChevronRight, Target, Shield, Swords, Brain, BookOpen, Lightbulb } from "lucide-react";
import Link from "next/link";

// --- Shared background (lighter version of main menu) ---
function HexGridBackground() {
  const hexagons = useMemo(() => {
    const hexes: { x: number; y: number; delay: number }[] = [];
    const size = 40;
    const w = size * Math.sqrt(3);
    const h = size * 1.5;
    for (let row = -2; row < 18; row++) {
      for (let col = -2; col < 28; col++) {
        const x = col * w + (row % 2 === 0 ? 0 : w / 2);
        const y = row * h;
        hexes.push({ x, y, delay: (row + col) * 0.02 });
      }
    }
    return hexes;
  }, []);

  return (
    <svg className="fixed inset-0 w-full h-full pointer-events-none opacity-[0.025]">
      {hexagons.map((hex, i) => (
        <motion.polygon
          key={i}
          points={hexPoints(hex.x, hex.y, 18)}
          fill="none"
          stroke="rgba(255,200,50,0.6)"
          strokeWidth={0.5}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: hex.delay, duration: 1 }}
        />
      ))}
    </svg>
  );
}

function hexPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
  }).join(" ");
}

// --- Inline marble ---
function InlineMarble({ color, size = 20 }: { color: "black" | "white"; size?: number }) {
  return (
    <span
      className="inline-block rounded-full align-middle"
      style={{
        width: size,
        height: size,
        background:
          color === "black"
            ? "radial-gradient(circle at 32% 28%, #666, #2a2a2a 50%, #111 80%, #000)"
            : "radial-gradient(circle at 32% 28%, #fff, #f0f0f0 30%, #ccc 60%, #aaa 85%, #888)",
        boxShadow:
          color === "black"
            ? "inset 0 -2px 4px rgba(0,0,0,0.7), inset 0 2px 4px rgba(255,255,255,0.1), 0 2px 6px rgba(0,0,0,0.5)"
            : "inset 0 -2px 4px rgba(0,0,0,0.12), inset 0 2px 6px rgba(255,255,255,0.9), 0 2px 6px rgba(0,0,0,0.25)",
      }}
    />
  );
}

// --- Diagram: board positions ---
function MiniBoard({ highlights }: { highlights?: { q: number; r: number; color: "black" | "white" | "target" }[] }) {
  const n = 2;
  const positions: { q: number; r: number }[] = [];
  for (let q = -n; q <= n; q++) {
    for (let r = -n; r <= n; r++) {
      const s = -q - r;
      if (Math.abs(s) <= n) {
        positions.push({ q, r });
      }
    }
  }

  const size = 16;
  const sqrt3 = Math.sqrt(3);

  function toPixel(q: number, r: number) {
    return {
      x: size * (sqrt3 * q + (sqrt3 / 2) * r),
      y: size * (1.5 * r),
    };
  }

  const highlightMap = new Map<string, "black" | "white" | "target">();
  highlights?.forEach((h) => highlightMap.set(`${h.q},${h.r}`, h.color));

  return (
    <svg width="140" height="120" viewBox="-60 -50 120 100" className="mx-auto">
      {positions.map((pos) => {
        const { x, y } = toPixel(pos.q, pos.r);
        const key = `${pos.q},${pos.r}`;
        const hl = highlightMap.get(key);

        return (
          <g key={key}>
            <circle cx={x} cy={y} r={8} fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.1)" strokeWidth={0.5} />
            {hl === "black" && (
              <circle cx={x} cy={y} r={7} fill="url(#blackMarble)" />
            )}
            {hl === "white" && (
              <circle cx={x} cy={y} r={7} fill="url(#whiteMarble)" />
            )}
            {hl === "target" && (
              <circle cx={x} cy={y} r={7} fill="none" stroke="rgba(74,222,128,0.8)" strokeWidth={1.5} strokeDasharray="3 2" />
            )}
          </g>
        );
      })}
      <defs>
        <radialGradient id="blackMarble" cx="0.35" cy="0.3">
          <stop offset="0%" stopColor="#666" />
          <stop offset="50%" stopColor="#222" />
          <stop offset="100%" stopColor="#000" />
        </radialGradient>
        <radialGradient id="whiteMarble" cx="0.35" cy="0.3">
          <stop offset="0%" stopColor="#fff" />
          <stop offset="40%" stopColor="#ddd" />
          <stop offset="100%" stopColor="#999" />
        </radialGradient>
      </defs>
    </svg>
  );
}

// --- Tab navigation ---
const tabs = [
  { id: "overview", label: "Overview", icon: BookOpen },
  { id: "rules", label: "Rules", icon: Target },
  { id: "moves", label: "Moves", icon: Swords },
  { id: "strategies", label: "Strategies", icon: Brain },
  { id: "tips", label: "Tips", icon: Lightbulb },
] as const;

type TabId = (typeof tabs)[number]["id"];

// --- Content sections ---

function OverviewContent() {
  return (
    <div className="space-y-6">
      <Section title="What is Abalone?">
        <p>
          Abalone is a two-player strategy board game designed by Michel Lalet and Laurent L&eacute;vi in 1987.
          It is played on a hexagonal board with 61 spaces, where each player starts with 14 marbles.
        </p>
        <p>
          The game is often compared to sumo wrestling — you win by pushing your opponent&apos;s marbles off the edge of the board.
          The first player to push <strong>6 opponent marbles</strong> off the board wins.
        </p>
      </Section>

      <Section title="The Board">
        <p>
          The board is a hexagon made up of 61 circular spaces. Each player begins with their 14 marbles
          arranged in a specific pattern on opposite sides of the board.
        </p>
        <div className="flex items-center gap-6 justify-center my-4">
          <div className="flex flex-col items-center gap-2">
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <InlineMarble key={i} color="black" size={24} />
              ))}
            </div>
            <span className="text-xs text-gray-500">Black (14 marbles)</span>
          </div>
          <span className="text-gray-600 text-lg">vs</span>
          <div className="flex flex-col items-center gap-2">
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <InlineMarble key={i} color="white" size={24} />
              ))}
            </div>
            <span className="text-xs text-gray-500">White (14 marbles)</span>
          </div>
        </div>
      </Section>

      <Section title="Objective">
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
          <p className="text-amber-200 font-medium text-center">
            Push 6 of your opponent&apos;s marbles off the board to win the game.
          </p>
        </div>
      </Section>
    </div>
  );
}

function RulesContent() {
  return (
    <div className="space-y-6">
      <Section title="Turn Order">
        <p>
          Black always moves first. Players alternate turns, moving one group of marbles per turn.
        </p>
      </Section>

      <Section title="Selection">
        <p>
          On your turn, select <strong>1, 2, or 3</strong> of your own marbles. If selecting multiple marbles,
          they must be adjacent and in a straight line along one of the six hex directions.
        </p>
        <div className="my-4">
          <MiniBoard
            highlights={[
              { q: -1, r: 0, color: "black" },
              { q: 0, r: 0, color: "black" },
              { q: 1, r: 0, color: "black" },
            ]}
          />
          <p className="text-center text-xs text-gray-500 mt-1">Three marbles selected in a line</p>
        </div>
      </Section>

      <Section title="Movement">
        <p>
          Marbles can move in any of the <strong>6 hexagonal directions</strong>.
          There are two types of moves:
        </p>
        <ul className="list-none space-y-3 mt-3">
          <li className="flex gap-3">
            <span className="text-amber-400 font-bold mt-0.5">1.</span>
            <div>
              <strong className="text-gray-200">Inline move</strong> — marbles move along their own line direction
              (the direction the group is aligned in). Can push opponent marbles.
            </div>
          </li>
          <li className="flex gap-3">
            <span className="text-amber-400 font-bold mt-0.5">2.</span>
            <div>
              <strong className="text-gray-200">Broadside move</strong> — marbles move perpendicular to their
              line. All marbles shift sideways together. Cannot push.
            </div>
          </li>
        </ul>
      </Section>

      <Section title="Pushing (Sumito)">
        <p>
          The signature mechanic of Abalone. When moving inline, you can push opponent marbles if you have
          <strong> numerical superiority</strong>:
        </p>
        <ul className="list-none space-y-2 mt-3">
          <li className="flex items-start gap-3">
            <Shield size={16} className="text-emerald-400 mt-1 shrink-0" />
            <span><strong>2 vs 1</strong> — Two of your marbles can push one opponent marble</span>
          </li>
          <li className="flex items-start gap-3">
            <Shield size={16} className="text-emerald-400 mt-1 shrink-0" />
            <span><strong>3 vs 1</strong> — Three can push one</span>
          </li>
          <li className="flex items-start gap-3">
            <Shield size={16} className="text-emerald-400 mt-1 shrink-0" />
            <span><strong>3 vs 2</strong> — Three can push two</span>
          </li>
        </ul>
        <div className="my-4">
          <MiniBoard
            highlights={[
              { q: -1, r: 0, color: "black" },
              { q: 0, r: 0, color: "black" },
              { q: 1, r: 0, color: "white" },
              { q: 2, r: 0, color: "target" },
            ]}
          />
          <p className="text-center text-xs text-gray-500 mt-1">2 vs 1 push — white marble gets pushed</p>
        </div>
        <p>
          If a pushed marble goes off the board edge, it is <strong>captured</strong> and removed from play.
        </p>
      </Section>

      <Section title="Winning">
        <p>
          The first player to push <strong>6 opponent marbles</strong> off the board wins.
          Players can also offer a <strong>draw</strong> during online play, or <strong>resign</strong> in
          local/bot games.
        </p>
      </Section>
    </div>
  );
}

function MovesContent() {
  return (
    <div className="space-y-6">
      <Section title="Single Marble Move">
        <p>
          A single marble can move to any adjacent empty space in any of the 6 directions.
        </p>
        <div className="my-4">
          <MiniBoard
            highlights={[
              { q: 0, r: 0, color: "black" },
              { q: 1, r: 0, color: "target" },
              { q: 0, r: -1, color: "target" },
              { q: -1, r: 1, color: "target" },
            ]}
          />
          <p className="text-center text-xs text-gray-500 mt-1">Single marble with possible moves (dashed)</p>
        </div>
      </Section>

      <Section title="Inline Movement">
        <p>
          When 2 or 3 marbles are in a line, they can move together <strong>along their line direction</strong>.
          The entire group shifts one space forward. This is the only move type that can push opponents.
        </p>
        <div className="bg-gray-800/50 rounded-lg p-3 mt-3">
          <p className="text-sm text-gray-300">
            <span className="text-amber-400">How to identify:</span> The direction of movement is the same as
            (or opposite to) the direction the marbles are aligned in.
          </p>
        </div>
      </Section>

      <Section title="Broadside Movement">
        <p>
          A group of 2 or 3 marbles can also move <strong>sideways</strong> — perpendicular to their line.
          Each marble moves to its adjacent space in that direction. All destination spaces must be empty.
        </p>
        <div className="bg-gray-800/50 rounded-lg p-3 mt-3">
          <p className="text-sm text-gray-300">
            <span className="text-emerald-400">Key rule:</span> Broadside moves <strong>cannot push</strong> opponent
            marbles. All target cells must be empty.
          </p>
        </div>
      </Section>

      <Section title="Reading the Board">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded-full bg-green-500/60" />
            <span>Green targets = safe moves (no push)</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded-full bg-red-500/60" />
            <span>Red targets = push moves (sumito)</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded-full border-2 border-blue-400/60" />
            <span>Blue ring = selected marble</span>
          </div>
        </div>
      </Section>
    </div>
  );
}

function StrategiesContent() {
  return (
    <div className="space-y-6">
      <Section title="Control the Center">
        <div className="flex items-start gap-3">
          <Target size={20} className="text-amber-400 mt-1 shrink-0" />
          <p>
            Marbles in the center of the board are much harder to push off because they are far from every edge.
            Move your marbles toward the center early in the game to establish a strong, defensible position.
          </p>
        </div>
      </Section>

      <Section title="Stay Grouped">
        <div className="flex items-start gap-3">
          <Shield size={20} className="text-emerald-400 mt-1 shrink-0" />
          <p>
            Keep your marbles close together. Isolated marbles are easy targets — a single marble can be pushed
            by any group of 2 or 3. A tight cluster creates mutual defense and enables powerful multi-marble pushes.
          </p>
        </div>
      </Section>

      <Section title="Attack the Edges">
        <div className="flex items-start gap-3">
          <Swords size={20} className="text-red-400 mt-1 shrink-0" />
          <p>
            Look for opponent marbles that are near the board edge or isolated from their group. These are
            vulnerable to being pushed off. Use 3-marble groups to push aggressively — they can push 1 or 2
            opponent marbles at once.
          </p>
        </div>
      </Section>

      <Section title="The Arrow Formation">
        <div className="flex items-start gap-3">
          <Brain size={20} className="text-purple-400 mt-1 shrink-0" />
          <p>
            A classic formation where you arrange marbles into a wedge or arrow shape pointed at the opponent.
            This lets you push with 3 marbles in multiple directions while maintaining a compact defense.
          </p>
        </div>
        <div className="my-4">
          <MiniBoard
            highlights={[
              { q: 0, r: -1, color: "black" },
              { q: -1, r: 0, color: "black" },
              { q: 0, r: 0, color: "black" },
              { q: 1, r: 0, color: "black" },
              { q: 0, r: 1, color: "black" },
            ]}
          />
          <p className="text-center text-xs text-gray-500 mt-1">Arrow / diamond formation</p>
        </div>
      </Section>

      <Section title="Avoid Splitting">
        <div className="flex items-start gap-3">
          <Lightbulb size={20} className="text-yellow-400 mt-1 shrink-0" />
          <p>
            Don&apos;t split your marbles into two separate groups. Your opponent can then use numerical
            superiority against each group individually. If you must spread out, maintain at least one strong
            connected core of 6+ marbles.
          </p>
        </div>
      </Section>

      <Section title="Use Broadside to Reposition">
        <p>
          Broadside moves are often overlooked, but they are essential for repositioning your group without
          weakening your formation. Use them to shift your attack angle or shore up a weak flank.
        </p>
      </Section>
    </div>
  );
}

function TipsContent() {
  return (
    <div className="space-y-6">
      <Section title="Quick Tips">
        <div className="space-y-3">
          {[
            { tip: "Don't rush to attack", detail: "Establish center control first. Early aggression often leaves you overextended." },
            { tip: "Count before pushing", detail: "Always verify you have numerical advantage (2v1 or 3v2) before attempting a sumito." },
            { tip: "Watch all six directions", detail: "The hexagonal board means threats can come from angles you might not expect." },
            { tip: "Trade wisely", detail: "Sometimes sacrificing a marble to gain a better position is worth it — but only if you're not already behind." },
            { tip: "Protect your flanks", detail: "When advancing, make sure your side marbles are supported. An unsupported flank is an invitation for a counter-push." },
            { tip: "Force your opponent to the edge", detail: "You don't always need to push directly. Positioning your marbles to threaten multiple edges limits your opponent's options." },
            { tip: "Think two moves ahead", detail: "Before committing to a push, consider what your opponent can do next turn. A push that leaves you vulnerable may not be worth it." },
          ].map(({ tip, detail }, i) => (
            <motion.div
              key={i}
              className="bg-gray-800/40 border border-gray-700/40 rounded-xl p-4"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <p className="text-gray-200 font-medium text-sm">{tip}</p>
              <p className="text-gray-400 text-xs mt-1">{detail}</p>
            </motion.div>
          ))}
        </div>
      </Section>

      <Section title="Controls">
        <div className="bg-gray-800/40 border border-gray-700/40 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Select marble</span>
            <span className="text-gray-200">Click on your marble</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Deselect marble</span>
            <span className="text-gray-200">Click selected marble again</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Move</span>
            <span className="text-gray-200">Click a green/red target</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Select multiple</span>
            <span className="text-gray-200">Click adjacent marbles (up to 3)</span>
          </div>
        </div>
      </Section>
    </div>
  );
}

// --- Helper components ---

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <h3 className="text-lg font-semibold text-gray-100 mb-3">{title}</h3>
      <div className="text-sm text-gray-300 leading-relaxed space-y-2">{children}</div>
    </motion.div>
  );
}

// --- Page ---
export default function LearnPage() {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const tabContent: Record<TabId, React.ReactNode> = {
    overview: <OverviewContent />,
    rules: <RulesContent />,
    moves: <MovesContent />,
    strategies: <StrategiesContent />,
    tips: <TipsContent />,
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#080c14]">
      {/* Background */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(30,25,50,1)_0%,_rgba(8,12,20,1)_70%)]" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_30%_20%,_rgba(180,130,30,0.03)_0%,_transparent_60%)]" />
      <HexGridBackground />
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,_transparent_30%,_rgba(0,0,0,0.5)_100%)]" />

      {/* Content */}
      <div className="relative z-10 min-h-screen">
        {/* Header */}
        <motion.header
          className="sticky top-0 z-20 backdrop-blur-xl bg-gray-950/60 border-b border-gray-800/50"
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 100, damping: 20 }}
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-2 text-gray-400 hover:text-gray-200 transition-colors group"
            >
              <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
              <span className="text-sm hidden sm:inline">Back to Menu</span>
            </Link>
            <div className="h-5 w-px bg-gray-700/50" />
            <h1
              className="text-xl font-bold"
              style={{
                background: "linear-gradient(180deg, #fde68a 0%, #f59e0b 50%, #d97706 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Learn Abalone
            </h1>
          </div>
        </motion.header>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar tabs */}
            <motion.nav
              className="lg:w-52 shrink-0"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              {/* Mobile: horizontal scroll, Desktop: vertical */}
              <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 lg:sticky lg:top-24">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                        isActive
                          ? "bg-amber-500/15 text-amber-300 border border-amber-500/25"
                          : "text-gray-400 hover:text-gray-200 hover:bg-gray-800/50 border border-transparent"
                      }`}
                    >
                      <Icon size={16} className={isActive ? "text-amber-400" : ""} />
                      {tab.label}
                      {isActive && (
                        <ChevronRight size={14} className="ml-auto hidden lg:block text-amber-500/50" />
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.nav>

            {/* Content area */}
            <motion.main
              className="flex-1 min-w-0"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
            >
              <div className="bg-gray-900/40 backdrop-blur-sm border border-gray-800/50 rounded-2xl p-6 sm:p-8">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                  >
                    {tabContent[activeTab]}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.main>
          </div>
        </div>
      </div>
    </div>
  );
}
