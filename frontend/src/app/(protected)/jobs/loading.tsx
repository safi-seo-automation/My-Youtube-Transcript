export default function JobsLoading() {
  return (
    <div className="flex flex-col gap-8">
      <div className="h-8 w-24 bg-[#F3E5D8] rounded-xl animate-pulse" />
      <div className="bg-white border border-[#E8D5C4] rounded-2xl overflow-hidden">
        <div className="px-5 py-3 border-b border-[#F3E5D8] flex gap-4">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="h-4 flex-1 bg-[#F3E5D8] rounded animate-pulse" />
          ))}
        </div>
        {[...Array(10)].map((_, i) => (
          <div key={i} className="px-5 py-3 border-b border-[#F3E5D8] flex gap-4">
            {[...Array(7)].map((_, j) => (
              <div key={j} className="h-4 flex-1 bg-[#F3E5D8] rounded animate-pulse" />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
