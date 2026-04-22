export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-8">
      <div className="h-10 w-48 bg-[#F3E5D8] rounded-xl animate-pulse" />
      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 md:col-span-5 h-48 bg-[#FAD4C0]/40 border border-[#E8D5C4] rounded-2xl animate-pulse" />
        <div className="col-span-12 md:col-span-4 h-48 bg-white border border-[#E8D5C4] rounded-2xl animate-pulse" />
        <div className="col-span-12 md:col-span-3 h-48 bg-white border border-[#E8D5C4] rounded-2xl animate-pulse" />
        <div className="col-span-12 md:col-span-8 h-64 bg-white border border-[#E8D5C4] rounded-2xl animate-pulse" />
        <div className="col-span-12 md:col-span-4 h-64 bg-white border border-[#E8D5C4] rounded-2xl animate-pulse" />
      </div>
    </div>
  )
}
