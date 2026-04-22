export default function TranscriptsLoading() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-36 bg-[#F3E5D8] rounded-xl animate-pulse" />
      <div className="flex gap-3">
        <div className="flex-1 h-10 bg-[#F3E5D8] rounded-xl animate-pulse" />
        <div className="w-40 h-10 bg-[#F3E5D8] rounded-xl animate-pulse" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-white border border-[#E8D5C4] rounded-2xl p-4 flex flex-col gap-3">
            <div className="h-32 bg-[#F3E5D8] rounded-xl animate-pulse" />
            <div className="h-4 bg-[#F3E5D8] rounded animate-pulse" />
            <div className="h-3 w-2/3 bg-[#F3E5D8] rounded animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  )
}
