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
            <div className="h-6 w-full bg-[#FDF1E4]/70 rounded-lg" />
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
