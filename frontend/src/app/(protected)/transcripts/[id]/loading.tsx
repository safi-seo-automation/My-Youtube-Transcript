export default function TranscriptDetailLoading() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-4 w-32 bg-[#F3E5D8] rounded animate-pulse" />
      <div className="bg-white border border-[#E8D5C4] rounded-2xl p-5 flex gap-4">
        <div className="w-32 h-20 rounded-xl bg-[#F3E5D8] animate-pulse flex-shrink-0" />
        <div className="flex flex-col gap-2 flex-1">
          <div className="h-5 bg-[#F3E5D8] rounded animate-pulse" />
          <div className="h-4 w-1/3 bg-[#F3E5D8] rounded animate-pulse" />
          <div className="h-3 w-1/4 bg-[#F3E5D8] rounded animate-pulse" />
        </div>
      </div>
      <div className="flex gap-3">
        <div className="flex-1 h-10 bg-[#F3E5D8] rounded-xl animate-pulse" />
        <div className="w-20 h-10 bg-[#F3E5D8] rounded-xl animate-pulse" />
        <div className="w-24 h-10 bg-[#F3E5D8] rounded-xl animate-pulse" />
      </div>
      <div className="bg-white border border-[#E8D5C4] rounded-2xl overflow-hidden">
        {[...Array(10)].map((_, i) => (
          <div key={i} className="flex gap-3 px-5 py-3 border-b border-[#F3E5D8]">
            <div className="w-14 h-4 bg-[#F3E5D8] rounded animate-pulse flex-shrink-0" />
            <div className="flex-1 h-4 bg-[#F3E5D8] rounded animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  )
}
