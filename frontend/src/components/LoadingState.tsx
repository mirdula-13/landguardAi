export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-10 text-command-muted text-sm">
      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-command-border border-t-blue-500" />
      {label}
    </div>
  );
}
