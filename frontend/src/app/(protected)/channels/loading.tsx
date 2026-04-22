export default function ChannelsLoading() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div className="h-8 w-32 bg-[#F3E5D8] rounded-xl animate-pulse" />
        <div className="h-9 w-28 bg-[#F3E5D8] rounded-xl animate-pulse" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-44 bg-white border border-[#E8D5C4] rounded-2xl animate-pulse" />
        ))}
      </div>
    </div>
  )
}
