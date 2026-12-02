import { ButtonLink } from "@/components/ui/Button";
import { LogoMark } from "@/components/ui/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="backdrop" aria-hidden />
      <div>
        <div className="mb-6 flex justify-center text-fg">
          <LogoMark size={52} />
        </div>
        <p className="font-mono text-sm text-ember">404</p>
        <h1 className="display mt-2 text-4xl font-medium">This one fell off the edge.</h1>
        <p className="mx-auto mt-3 max-w-sm text-muted">
          The page or room you&apos;re looking for doesn&apos;t exist. Room links are case-sensitive and 12 characters long.
        </p>
        <ButtonLink href="/" variant="primary" className="mt-8">
          Back to the board
        </ButtonLink>
      </div>
    </main>
  );
}
