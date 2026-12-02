"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, Flag, Handshake, Loader2, Share2, WifiOff } from "lucide-react";
import { Board } from "@/components/board/Board";
import { Button, ButtonLink } from "@/components/ui/Button";
import { GameLayout, TurnStatus } from "@/components/game/GameLayout";
import { GameOverDialog } from "@/components/game/GameOverDialog";
import { LogoMark } from "@/components/ui/Logo";
import { LAYOUTS, PLAYER_NAME, createGame, opponentOf, type GameResult, type Player } from "@/lib/engine";
import { nextSelection } from "@/lib/selection";
import { useOnlineRoom } from "@/lib/online/useOnlineRoom";
import { useGameSounds } from "@/lib/useGameSounds";
import { play } from "@/lib/sound";

const EMPTY_GAME = createGame();

export function OnlineGameScreen({ roomId }: { roomId: string }) {
  const { client, snapshot } = useOnlineRoom(roomId);
  const { model, seat, present, status, error, connection } = snapshot;
  const game = snapshot.game ?? EMPTY_GAME;

  const [sel, setSel] = useState<{ key: string; cells: number[] }>({ key: "", cells: [] });
  const selKey = `${model?.round ?? 0}:${game.ply}`;
  const selection = sel.key === selKey ? sel.cells : [];
  const [dismissed, setDismissed] = useState<GameResult | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);

  useGameSounds(game, seat);

  const opponentId = seat && model ? model.seats[opponentOf(seat)] : null;
  const waitingForOpponent = !!model && !!seat && !opponentId;
  const actor: Player | null = seat && opponentId && !game.result && game.turn === seat ? seat : null;
  const drawOffer = model?.drawOffer ?? null;
  const rematchOffer = model?.rematchOffer ?? null;

  // Chime when the opponent offers a draw or rematch.
  useEffect(() => {
    if ((drawOffer && drawOffer !== seat) || (rematchOffer && rematchOffer !== seat)) play("notify");
  }, [drawOffer, rematchOffer, seat]);

  useEffect(() => {
    if (!confirmResign) return;
    const t = setTimeout(() => setConfirmResign(false), 3000);
    return () => clearTimeout(t);
  }, [confirmResign]);

  const round = model?.round ?? 0;
  const act = client?.act.bind(client);

  if (!model) {
    return <Lobby status={status} error={error} roomId={roomId} />;
  }

  const bottomColor: Player = seat ?? "white";
  const topColor = opponentOf(bottomColor);
  const flipped = bottomColor === "black";

  const plate = (color: Player) => {
    const id = model.seats[color];
    return {
      color,
      name: seat ? (color === seat ? "You" : "Opponent") : PLAYER_NAME[color],
      detail: !id ? "Waiting to join…" : PLAYER_NAME[color],
      captured: game.lost[opponentOf(color)],
      active: !game.result && !!model.seats.white && game.turn === color,
      presence: id ? (present.has(id) ? ("online" as const) : ("offline" as const)) : undefined,
    };
  };

  const opponentAway = !!opponentId && !present.has(opponentId);

  let statusNode;
  if (waitingForOpponent) {
    statusNode = <TurnStatus title="Waiting for your opponent" hint="Share the room link below. You play Onyx and open the game." />;
  } else if (!seat) {
    statusNode = (
      <TurnStatus title="Spectating" hint={game.result ? "This game has ended." : `${PLAYER_NAME[game.turn]} to move.`} />
    );
  } else if (game.result) {
    statusNode = <TurnStatus title="Game over" hint="Offer a rematch, and colours swap." />;
  } else if (drawOffer && drawOffer !== seat) {
    statusNode = (
      <div className="space-y-3">
        <TurnStatus tone="warn" title="Draw offered" hint="Your opponent proposes ending the game as a draw." />
        <div className="flex gap-2">
          <Button size="sm" variant="primary" onClick={() => act?.({ name: "draw", round, action: "accept" })}>
            Accept draw
          </Button>
          <Button size="sm" onClick={() => act?.({ name: "draw", round, action: "decline" })}>
            Decline
          </Button>
        </div>
      </div>
    );
  } else if (game.turn === seat) {
    statusNode = (
      <TurnStatus
        tone="you"
        title="Your move"
        hint={selection.length ? "Choose an arrow. Orange arrows push." : "Select 1–3 of your marbles in a straight line."}
      />
    );
  } else {
    statusNode = (
      <TurnStatus
        title="Opponent's move"
        hint={opponentAway ? "Your opponent disconnected. They can rejoin with the same link." : "Waiting for their move…"}
      />
    );
  }

  const actions = seat && !waitingForOpponent && !game.result && (
    <>
      <Button
        size="sm"
        disabled={!!drawOffer}
        onClick={() => act?.({ name: "draw", round, action: "offer" })}
      >
        <Handshake size={16} /> {drawOffer === seat ? "Draw offered" : "Offer draw"}
      </Button>
      <Button
        size="sm"
        variant="danger"
        onClick={() => {
          if (confirmResign) {
            act?.({ name: "resign", round });
            setConfirmResign(false);
          } else setConfirmResign(true);
        }}
      >
        <Flag size={16} /> {confirmResign ? "Tap again to resign" : "Resign"}
      </Button>
    </>
  );

  const rematchButton = seat ? (
    rematchOffer && rematchOffer !== seat ? (
      <Button variant="primary" size="lg" onClick={() => act?.({ name: "rematch", round, action: "accept" })}>
        Accept rematch
      </Button>
    ) : (
      <Button
        variant="primary"
        size="lg"
        disabled={rematchOffer === seat}
        onClick={() => act?.({ name: "rematch", round, action: "offer" })}
      >
        {rematchOffer === seat ? "Rematch offered…" : "Offer rematch"}
      </Button>
    )
  ) : null;

  return (
    <GameLayout
      mode="Online match"
      modeDetail={`${LAYOUTS[model.layout].name}${model.round ? ` · Game ${model.round + 1}` : ""}`}
      top={plate(topColor)}
      bottom={plate(bottomColor)}
      status={statusNode}
      actions={actions}
      history={game.history}
      flipped={flipped}
      aside={
        <>
          {(waitingForOpponent || !seat) && <InviteCard />}
          {game.result && seat && <div className="flex flex-col gap-2">{rematchButton}</div>}
          {connection !== "online" && (
            <p className="flex items-center gap-2 rounded-xl border border-ember/30 bg-ember/10 px-3 py-2 text-sm text-ember-soft">
              <WifiOff size={16} /> {error ?? "Reconnecting…"}
            </p>
          )}
        </>
      }
      board={
        <>
          <Board
            game={game}
            selection={selection}
            actor={actor}
            flipped={flipped}
            onSelect={(cell) => {
              if (!actor) return;
              play("select");
              setSel({ key: selKey, cells: nextSelection(game.board, selection, cell, actor) });
            }}
            onMove={(dir) => {
              if (!selection.length) return;
              act?.({ name: "move", round, ply: game.ply, cells: selection, dir });
            }}
            onClear={() => setSel({ key: selKey, cells: [] })}
            label="Edgefall online board"
          />
          <AnimatePresence>
            {waitingForOpponent && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 grid place-items-center"
              >
                <div className="rounded-2xl border border-line-strong bg-surface/90 px-5 py-4 text-center shadow-2xl backdrop-blur">
                  <Loader2 className="mx-auto mb-2 animate-spin text-glacier" size={22} />
                  <p className="font-medium">Waiting for a challenger</p>
                  <p className="text-sm text-muted">The game starts when they open your link.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      }
      overlay={
        <GameOverDialog
          game={game}
          perspective={seat}
          open={!!game.result && dismissed !== game.result}
          onClose={() => setDismissed(game.result)}
          actions={
            <>
              {rematchButton}
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => setDismissed(game.result)}>Review board</Button>
                <ButtonLink href="/">Main menu</ButtonLink>
              </div>
            </>
          }
        />
      }
    />
  );
}

function InviteCard() {
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState("");
  useEffect(() => {
    // window is only available after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(window.location.href);
  }, []);
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the field is selectable */
    }
  };

  return (
    <div className="rounded-2xl border border-glacier/25 bg-glacier/[0.06] p-4">
      <p className="mb-2 text-sm font-medium text-fg">Invite a friend</p>
      <div className="flex gap-2">
        <input
          readOnly
          value={url}
          aria-label="Room link"
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 flex-1 rounded-xl border border-line bg-ink-2 px-3 font-mono text-xs text-muted outline-none focus:border-glacier/50"
        />
        <Button size="sm" variant="primary" onClick={copy} aria-label="Copy room link">
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? "Copied" : "Copy"}
        </Button>
        {canShare && (
          <Button
            size="sm"
            aria-label="Share room link"
            onClick={() => navigator.share({ title: "Edgefall", text: "Play Edgefall with me", url }).catch(() => {})}
          >
            <Share2 size={16} />
          </Button>
        )}
      </div>
      <p className="mt-2 text-xs text-faint">Anyone with this link can join or watch. Only share it with people you trust.</p>
    </div>
  );
}

function Lobby({ status, error, roomId }: { status: string; error: string | null; roomId: string }) {
  const isError = status === "error";
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="backdrop" aria-hidden />
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-3xl border border-line-strong bg-surface/80 p-8 text-center shadow-2xl backdrop-blur"
      >
        <div className="mb-5 flex justify-center text-fg">
          <LogoMark size={44} />
        </div>
        {isError ? (
          <>
            <h1 className="display text-2xl font-semibold">Couldn&apos;t connect</h1>
            <p className="mt-2 text-sm text-muted">{error ?? "Something went wrong."}</p>
            <div className="mt-6 flex justify-center gap-2">
              <Button variant="primary" onClick={() => window.location.reload()}>
                Try again
              </Button>
              <ButtonLink href="/">Main menu</ButtonLink>
            </div>
          </>
        ) : status === "waiting-host" ? (
          <>
            <h1 className="display text-2xl font-semibold">Waiting for the host</h1>
            <p className="mt-2 text-sm text-muted">
              Room <span className="font-mono text-fg">{roomId}</span> isn&apos;t open yet. Keep this page open and the
              game will appear when the host arrives.
            </p>
            <Loader2 className="mx-auto mt-6 animate-spin text-glacier" />
          </>
        ) : (
          <>
            <h1 className="display text-2xl font-semibold">Joining room…</h1>
            <p className="mt-2 text-sm text-muted">Connecting securely and syncing the board.</p>
            {error && <p className="mt-3 text-sm text-ember-soft">{error}</p>}
            <Loader2 className="mx-auto mt-6 animate-spin text-glacier" />
          </>
        )}
      </motion.div>
    </main>
  );
}
