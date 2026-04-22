export default function ScrapeLoading() {
  return (
    <div className="flex flex-col gap-8 max-w-xl">
      <div className="h-8 w-40 bg-[#F3E5D8] rounded-xl animate-pulse" />
      <div className="bg-white border border-[#E8D5C4] rounded-2xl p-6 flex flex-col gap-4">
        <div className="h-6 w-36 bg-[#F3E5D8] rounded-lg animate-pulse" />
        <div className="h-10 bg-[#F3E5D8] rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-10 bg-[#F3E5D8] rounded-xl animate-pulse" />
          <div className="h-10 bg-[#F3E5D8] rounded-xl animate-pulse" />
        </div>
        <div className="h-10 bg-[#F3E5D8] rounded-xl animate-pulse" />
      </div>
    </div>
  )
}
