export function EventCardGridSkeleton() {
  return (
    <div
      aria-label="Loading events"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden animate-pulse"
        >
          <div className="aspect-video w-full bg-surface-container" />
          <div className="p-5 space-y-3">
            <div className="flex justify-between">
              <div className="h-5 w-20 rounded-full bg-surface-container" />
              <div className="h-4 w-16 rounded bg-surface-container-low" />
            </div>
            <div className="h-6 w-3/4 rounded bg-surface-container" />
            <div className="h-4 w-1/2 rounded bg-surface-container-low" />
            <div className="h-4 w-2/3 rounded bg-surface-container-low" />
            <div className="pt-4 border-t border-outline-variant flex justify-between items-center">
              <div className="h-6 w-20 rounded bg-surface-container" />
              <div className="h-9 w-28 rounded-lg bg-surface-container" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function BookingsListSkeleton() {
  return (
    <div aria-label="Loading bookings" className="space-y-5">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col md:flex-row gap-6 animate-pulse"
        >
          <div className="w-full md:w-64 aspect-video rounded-lg bg-surface-container shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="h-5 w-36 rounded bg-surface-container" />
            <div className="h-6 w-2/3 rounded bg-surface-container" />
            <div className="h-4 w-1/2 rounded bg-surface-container-low" />
            <div className="pt-4 border-t border-outline-variant flex justify-between">
              <div className="h-5 w-40 rounded bg-surface-container-low" />
              <div className="h-9 w-32 rounded-lg bg-surface-container" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
