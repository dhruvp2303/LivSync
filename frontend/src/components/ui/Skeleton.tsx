/**
 * Subtle card skeleton placeholder while live listings/profiles load.
 */
export function CardSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs animate-pulse"
        >
          <div className="h-52 bg-slate-200/70" />
          <div className="p-4 space-y-2.5">
            <div className="h-4 w-2/3 bg-slate-200/80 rounded-lg" />
            <div className="h-3 w-1/2 bg-slate-100 rounded-lg" />
            <div className="h-6 w-full bg-slate-100 rounded-lg" />
            <div className="pt-2 border-t border-slate-100 flex justify-between">
              <div className="h-4 w-24 bg-slate-200/70 rounded-lg" />
              <div className="h-4 w-16 bg-slate-100 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
