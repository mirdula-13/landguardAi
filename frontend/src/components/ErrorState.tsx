export function ErrorState({ label }: { label: string }) {
  return (
    <div className="rounded border border-red-900/50 bg-red-950/30 px-3 py-2 text-sm text-red-400">{label}</div>
  );
}
