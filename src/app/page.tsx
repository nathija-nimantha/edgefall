"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Globe, Bot, Users, BookOpen } from "lucide-react";
import Link from "next/link";
import { GameProvider, useGame } from "@/lib/GameContext";
import GameView from "@/components/GameView";
import BotHandler from "@/components/BotHandler";

// --- Floating background marbles ---
interface FloatingMarble {
  id: number;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
  color: "black" | "white";
  drift: number;
}

function useFloatingMarbles(count: number): FloatingMarble[] {
  return useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 20 + Math.random() * 50,
      duration: 18 + Math.random() * 22,
      delay: Math.random() * -30,
      color: (Math.random() > 0.5 ? "white" : "black") as "black" | "white",
      drift: 15 + Math.random() * 30,
    }));
  }, [count]);
}

function FloatingMarbles() {
  const marbles = useFloatingMarbles(14);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none">
      {marbles.map((m) => (
        <motion.div
          key={m.id}
          className="absolute rounded-full"
          style={{
            width: m.size,
            height: m.size,
            left: `${m.x}%`,
            top: `${m.y}%`,
            background:
              m.color === "black"
                ? `radial-gradient(circle at 35% 30%, rgba(100,100,100,0.15), rgba(0,0,0,0.2) 60%, rgba(0,0,0,0.08))`
                : `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.18), rgba(200,200,200,0.1) 60%, rgba(150,150,150,0.05))`,
            boxShadow:
              m.color === "black"
                ? "0 0 20px rgba(0,0,0,0.15)"
                : "0 0 20px rgba(255,255,255,0.08)",
          }}
          animate={{
            y: [0, -m.drift, 0, m.drift * 0.7, 0],
            x: [0, m.drift * 0.5, -m.drift * 0.3, 0],
            rotate: [0, 180, 360],
          }}
          transition={{
            duration: m.duration,
            repeat: Infinity,
            ease: "easeInOut",
            delay: m.delay,
          }}
        />
      ))}
    </div>
  );
}

// --- Hex grid background ---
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
        hexes.push({ x, y, delay: (row + col) * 0.05 });
      }
    }
    return hexes;
  }, []);

  return (
    <svg className="fixed inset-0 w-full h-full pointer-events-none opacity-[0.03]">
      {hexagons.map((hex, i) => (
        <motion.polygon
          key={i}
          points={hexPoints(hex.x, hex.y, 18)}
          fill="none"
          stroke="rgba(255,200,50,0.6)"
          strokeWidth={0.5}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: hex.delay, duration: 1.5 }}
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

// --- Showcase marbles with entrance animation ---
function ShowcaseMarbles() {
  const blackMarbles = [0, 1, 2, 3, 4];
  const whiteMarbles = [0, 1, 2, 3, 4];

  return (
    <div className="flex justify-center items-center gap-1 py-2">
      {/* Black marbles rolling in from left */}
      {blackMarbles.map((i) => (
        <motion.div
          key={`b${i}`}
          className="rounded-full"
          style={{
            width: 36,
            height: 36,
            background:
              "radial-gradient(circle at 32% 28%, #666, #2a2a2a 50%, #111 80%, #000)",
            boxShadow:
              "inset 0 -3px 8px rgba(0,0,0,0.7), inset 0 3px 8px rgba(255,255,255,0.12), 0 4px 12px rgba(0,0,0,0.6), 0 0 20px rgba(0,0,0,0.2)",
          }}
          initial={{ x: -300 - i * 60, opacity: 0, rotate: -720 }}
          animate={{ x: 0, opacity: 1, rotate: 0 }}
          transition={{
            type: "spring",
            stiffness: 80,
            damping: 14,
            delay: 0.8 + i * 0.12,
          }}
        />
      ))}

      <motion.div
        className="w-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2 }}
      />

      {/* White marbles rolling in from right */}
      {whiteMarbles.map((i) => (
        <motion.div
          key={`w${i}`}
          className="rounded-full"
          style={{
            width: 36,
            height: 36,
            background:
              "radial-gradient(circle at 32% 28%, #fff, #f0f0f0 30%, #ccc 60%, #aaa 85%, #888)",
            boxShadow:
              "inset 0 -3px 6px rgba(0,0,0,0.15), inset 0 3px 10px rgba(255,255,255,0.95), 0 4px 12px rgba(0,0,0,0.3), 0 0 20px rgba(255,255,255,0.1)",
          }}
          initial={{ x: 300 + i * 60, opacity: 0, rotate: 720 }}
          animate={{ x: 0, opacity: 1, rotate: 0 }}
          transition={{
            type: "spring",
            stiffness: 80,
            damping: 14,
            delay: 0.8 + i * 0.12,
          }}
        />
      ))}
    </div>
  );
}

// --- Menu button component ---
function MenuButton({
  onClick,
  icon: Icon,
  label,
  sublabel,
  variant,
  delay,
}: {
  onClick: () => void;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  sublabel: string;
  variant: "primary" | "secondary" | "tertiary";
  delay: number;
}) {
  const styles = {
    primary: {
      bg: "bg-gradient-to-r from-amber-600/90 via-amber-500/90 to-amber-600/90",
      hover: "hover:from-amber-500 hover:via-amber-400 hover:to-amber-500",
      border: "border-amber-400/30",
      glow: "hover:shadow-amber-500/25",
      iconBg: "bg-amber-700/50",
      textColor: "text-white",
      subColor: "text-amber-200/70",
    },
    secondary: {
      bg: "bg-gradient-to-r from-emerald-700/90 via-emerald-600/90 to-emerald-700/90",
      hover: "hover:from-emerald-600 hover:via-emerald-500 hover:to-emerald-600",
      border: "border-emerald-400/20",
      glow: "hover:shadow-emerald-500/20",
      iconBg: "bg-emerald-800/50",
      textColor: "text-white",
      subColor: "text-emerald-200/60",
    },
    tertiary: {
      bg: "bg-gradient-to-r from-gray-800/90 via-gray-750/90 to-gray-800/90",
      hover: "hover:from-gray-700 hover:via-gray-600 hover:to-gray-700",
      border: "border-gray-500/20",
      glow: "hover:shadow-gray-400/10",
      iconBg: "bg-gray-700/50",
      textColor: "text-gray-100",
      subColor: "text-gray-400",
    },
  };

  const s = styles[variant];

  return (
    <motion.button
      onClick={onClick}
      className={`w-full flex items-center gap-4 py-4 px-5 ${s.bg} ${s.hover} ${s.textColor} rounded-2xl font-semibold text-lg transition-all duration-300 border ${s.border} shadow-lg ${s.glow} hover:shadow-xl backdrop-blur-sm group`}
      initial={{ y: 60, opacity: 0, scale: 0.9 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{
        type: "spring",
        stiffness: 100,
        damping: 16,
        delay,
      }}
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.97 }}
    >
      <div
        className={`w-11 h-11 rounded-xl ${s.iconBg} flex items-center justify-center transition-transform duration-300 group-hover:scale-110`}
      >
        <Icon size={22} />
      </div>
      <div className="flex flex-col items-start">
        <span className="leading-tight">{label}</span>
        <span className={`text-xs font-normal ${s.subColor}`}>{sublabel}</span>
      </div>
    </motion.button>
  );
}

// --- Main menu ---
function MainMenu({
  onPlay,
  onBot,
  onLocal,
}: {
  onPlay: () => void;
  onBot: () => void;
  onLocal: () => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#080c14]">
      {/* Layered background */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(30,25,50,1)_0%,_rgba(8,12,20,1)_70%)]" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_30%_20%,_rgba(180,130,30,0.04)_0%,_transparent_60%)]" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_70%_80%,_rgba(100,140,200,0.03)_0%,_transparent_60%)]" />

      <HexGridBackground />
      <FloatingMarbles />

      {/* Vignette */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,_transparent_30%,_rgba(0,0,0,0.6)_100%)]" />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className="max-w-lg w-full flex flex-col items-center">
          {/* Title glow backdrop */}
          <motion.div
            className="absolute w-80 h-80 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(255,200,50,0.08) 0%, transparent 70%)",
              filter: "blur(40px)",
            }}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 2, ease: "easeOut" }}
          />

          {/* Title */}
          <motion.div
            className="text-center mb-2 relative"
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 60,
              damping: 15,
              delay: 0.2,
            }}
          >
            <h1
              className="text-7xl sm:text-8xl font-extrabold tracking-tight"
              style={{
                background:
                  "linear-gradient(180deg, #fde68a 0%, #f59e0b 40%, #d97706 70%, #92400e 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: "drop-shadow(0 0 30px rgba(245,158,11,0.3))",
              }}
            >
              Abalone
            </h1>
          </motion.div>

          {/* Subtitle */}
          <motion.p
            className="text-gray-400 text-base tracking-widest uppercase mb-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 1 }}
          >
            The Classic Marble Strategy Game
          </motion.p>

          {/* Marbles showcase */}
          <div className="mb-10">
            <ShowcaseMarbles />
          </div>

          {/* Divider line */}
          <motion.div
            className="w-full max-w-sm h-px mb-8"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(245,158,11,0.3) 50%, transparent 100%)",
            }}
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ delay: 1.4, duration: 0.8 }}
          />

          {/* Menu buttons */}
          <div className="w-full max-w-sm space-y-3">
            <MenuButton
              onClick={onPlay}
              icon={Globe}
              label="Play Online"
              sublabel="Challenge a friend via link"
              variant="primary"
              delay={1.6}
            />
            <MenuButton
              onClick={onBot}
              icon={Bot}
              label="Play vs Bot"
              sublabel="Test your skills against AI"
              variant="secondary"
              delay={1.75}
            />
            <MenuButton
              onClick={onLocal}
              icon={Users}
              label="Local 2 Player"
              sublabel="Pass and play on one device"
              variant="tertiary"
              delay={1.9}
            />
          </div>

          {/* Learn link */}
          <motion.div
            className="mt-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.2, duration: 0.8 }}
          >
            <Link
              href="/learn"
              className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-amber-300 transition-colors group"
            >
              <BookOpen size={16} className="group-hover:text-amber-400 transition-colors" />
              <span>How to Play</span>
            </Link>
          </motion.div>

          {/* Footer tagline */}
          <motion.p
            className="mt-4 text-xs text-gray-600 tracking-wide"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.4, duration: 1 }}
          >
            Push 6 opponent marbles off the board to win
          </motion.p>
        </div>
      </div>
    </div>
  );
}

// --- Page root ---
export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"menu" | "local" | "bot">("menu");

  const createRoom = () => {
    const roomId = Math.random().toString(36).slice(2, 8);
    router.push(`/game/${roomId}`);
  };

  if (mode === "bot") {
    return (
      <GameProvider>
        <BotGame onBack={() => setMode("menu")} />
      </GameProvider>
    );
  }

  if (mode === "local") {
    return (
      <GameProvider>
        <LocalGame onBack={() => setMode("menu")} />
      </GameProvider>
    );
  }

  return (
    <MainMenu
      onPlay={createRoom}
      onBot={() => setMode("bot")}
      onLocal={() => setMode("local")}
    />
  );
}

// --- Game mode components (unchanged) ---

function LocalGame({ onBack }: { onBack: () => void }) {
  return (
    <div className="relative">
      <button
        onClick={onBack}
        className="fixed top-4 left-4 z-50 px-4 py-2 bg-gray-800/80 hover:bg-gray-700 text-gray-300 rounded-lg text-sm border border-gray-700/50 transition-colors"
      >
        Back
      </button>
      <LocalGameInner />
    </div>
  );
}

function LocalGameInner() {
  const { state, dispatch } = useGame();

  useEffect(() => {
    dispatch({ type: "SET_GAME_MODE", mode: "local" });
    dispatch({ type: "SET_LOCAL_PLAYER", player: state.gameState.currentPlayer });
    dispatch({ type: "SET_GAME_STARTED", started: true });
    dispatch({ type: "SET_OPPONENT_CONNECTED", connected: true });
  }, [state.gameState.currentPlayer, dispatch]);

  return <GameView roomId="local" isLocal />;
}

function BotGame({ onBack }: { onBack: () => void }) {
  return (
    <div className="relative">
      <button
        onClick={onBack}
        className="fixed top-4 left-4 z-50 px-4 py-2 bg-gray-800/80 hover:bg-gray-700 text-gray-300 rounded-lg text-sm border border-gray-700/50 transition-colors"
      >
        Back
      </button>
      <BotGameInner />
    </div>
  );
}

function BotGameInner() {
  const { dispatch } = useGame();

  useEffect(() => {
    dispatch({ type: "SET_GAME_MODE", mode: "bot" });
    dispatch({ type: "SET_LOCAL_PLAYER", player: "black" });
    dispatch({ type: "SET_GAME_STARTED", started: true });
    dispatch({ type: "SET_OPPONENT_CONNECTED", connected: true });
  }, [dispatch]);

  return (
    <>
      <BotHandler botPlayer="white" />
      <GameView roomId="bot" isLocal />
    </>
  );
}
