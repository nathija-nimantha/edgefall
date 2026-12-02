"use client";

import { useEffect, useState } from "react";
import { Flag, RotateCcw, Undo2 } from "lucide-react";
import { Board } from "@/components/board/Board";
import { Button, ButtonLink } from "@/components/ui/Button";
import { GameLayout, TurnStatus } from "./GameLayout";
import { GameOverDialog } from "./GameOverDialog";
import { LAYOUTS, PLAYER_NAME, opponentOf, type GameResult, type LayoutId, type Player } from "@/lib/engine";
import { BOT_LEVELS, type BotLevel } from "@/lib/bot";
import { useLocalGame } from "@/lib/useLocalGame";
import { useGameSounds } from "@/lib/useGameSounds";

export function LocalGameScreen(
  props: { kind: "bot"; layout: LayoutId; level: BotLevel; human: Player } | { kind: "local"; layout: LayoutId },
) {
  const isBot = props.kind === "bot";
  const human: Player | null = isBot ? props.human : null;
  const botSide = human ? opponentOf(human) : null;
  const g = useLocalGame({
    layout: props.layout,
    bot: isBot && botSide ? { side: botSide, level: props.level } : undefined,
    storageKey: isBot ? `bot:${props.level}:${props.human}:${props.layout}` : `local:${props.layout}`,
  });
  const { game } = g;
  useGameSounds(game, human);

  const [dismissed, setDismissed] = useState<GameResult | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  const overOpen = !!game.result && dismissed !== game.result;

  useEffect(() => {
    if (!confirmResign) return;
    const t = setTimeout(() => setConfirmResign(false), 3000);
    return () => clearTimeout(t);
  }, [confirmResign]);

  // Human sits at the bottom. Onyx starts at the top of the unflipped board.
  const bottomColor: Player = human ?? "white";
  const flipped = bottomColor === "black";
  const topColor = opponentOf(bottomColor);
  const levelName = isBot ? BOT_LEVELS[props.level].name : "";

  const plate = (color: Player) => ({
    color,
    name: isBot ? (color === human ? "You" : "Edgefall Bot") : PLAYER_NAME[color],
    detail: isBot ? (color === human ? PLAYER_NAME[color] : `${PLAYER_NAME[color]} · ${levelName}`) : undefined,
    captured: game.lost[opponentOf(color)],
    active: !game.result && game.turn === color,
    thinking: isBot && color === botSide && g.thinking,
  });

  let status;
  if (game.result) {
    status = <TurnStatus title="Game over" hint="Start a new game or undo to keep playing." />;
  } else if (isBot && game.turn === botSide) {
    status = <TurnStatus title="Bot is thinking…" hint={`${levelName} difficulty`} />;
  } else {
    const who = isBot ? "Your move" : `${PLAYER_NAME[game.turn]} to move`;
    status = (
      <TurnStatus
        tone="you"
        title={who}
        hint={
          g.selection.length
            ? "Choose an arrow. Orange arrows push, and a pulsing ring pushes a marble off the edge."
            : "Select 1–3 of your marbles in a straight line."
        }
      />
    );
  }

  const actions = (
    <>
      <Button onClick={g.undo} disabled={!g.canUndo} size="sm">
        <Undo2 size={16} /> Undo
      </Button>
      {!game.result && (
        <Button
          variant="danger"
          size="sm"
          onClick={() => {
            if (confirmResign) {
              g.resign();
              setConfirmResign(false);
            } else setConfirmResign(true);
          }}
        >
          <Flag size={16} /> {confirmResign ? "Tap again to resign" : "Resign"}
        </Button>
      )}
      <Button size="sm" variant="ghost" onClick={() => g.reset()}>
        <RotateCcw size={16} /> New game
      </Button>
    </>
  );

  return (
    <GameLayout
      mode={isBot ? "Versus bot" : "Pass & play"}
      modeDetail={`${isBot ? `${levelName} · ` : ""}${LAYOUTS[props.layout].name}`}
      top={plate(topColor)}
      bottom={plate(bottomColor)}
      status={status}
      actions={actions}
      history={game.history}
      flipped={flipped}
      board={
        <Board
          game={game}
          selection={g.selection}
          actor={g.actor}
          flipped={flipped}
          onSelect={g.select}
          onMove={g.move}
          onClear={g.clear}
          label={`Edgefall board. ${PLAYER_NAME[game.turn]} to move.`}
        />
      }
      overlay={
        <GameOverDialog
          game={game}
          perspective={human}
          open={overOpen}
          onClose={() => setDismissed(game.result)}
          actions={
            <>
              <Button variant="primary" size="lg" onClick={() => g.reset()}>
                Play again
              </Button>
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
