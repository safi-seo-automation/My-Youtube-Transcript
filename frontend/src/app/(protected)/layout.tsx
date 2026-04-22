import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import Navbar from '@/components/Navbar'

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen w-full bg-[#FFF5E6]">
      <Navbar />
      <main className="flex-1 flex flex-col pt-6 pb-24 md:pb-8 px-4 md:px-8 max-w-full md:max-w-[calc(100vw-16rem)] min-h-screen">
        {children}
      </main>
    </div>
  )
}
