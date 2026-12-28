/**
 * Subtle card skeleton placeholder while live listings/profiles load.
 */
export function CardSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl overflow-hidden shadow-[0_10px_30px_rgba(24,22,20,0.05)] animate-pulse"
        >
          <div className="h-52 bg-[#F3F1EE]" />
          <div className="p-4 space-y-2.5">
            <div className="h-4 w-2/3 bg-[#EDE9E4] rounded-lg" />
            <div className="h-3 w-1/2 bg-[#F5F3F0] rounded-lg" />
            <div className="h-6 w-full bg-[#FFF1F3]/70 rounded-lg" />
            <div className="pt-2 border-t border-[#F3F1EE] flex justify-between">
              <div className="h-4 w-24 bg-[#EDE9E4] rounded-lg" />
              <div className="h-4 w-16 bg-[#F5F3F0] rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Full-page Suspense fallback skeleton to prevent empty flashes and layout shifts
 * when lazy-loaded routes mount.
 */
export function PageSkeleton() {
  return (
    <div
      className="min-h-screen bg-[#F8FAFC] px-4 sm:px-6 py-8 max-w-6xl mx-auto space-y-6 animate-pulse"
      aria-busy="true"
      aria-label="Loading page content"
    >
      <div className="space-y-2">
        <div className="h-7 w-48 bg-[#E2E8F0] rounded-xl" />
        <div className="h-4 w-72 max-w-full bg-[#EEF2F6] rounded-lg" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden p-4 space-y-3"
          >
            <div className="h-44 bg-[#F1F5F9] rounded-xl" />
            <div className="h-4 w-2/3 bg-[#E2E8F0] rounded-lg" />
            <div className="h-3 w-1/2 bg-[#F1F5F9] rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}
