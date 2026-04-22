'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'

export async function deleteTranscript(transcriptId: string, redirectAfter = false) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('transcripts')
    .delete()
    .eq('id', transcriptId)
    .eq('user_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/transcripts')
  revalidatePath('/dashboard')

  if (redirectAfter) redirect('/transcripts')
  return { success: true }
}
