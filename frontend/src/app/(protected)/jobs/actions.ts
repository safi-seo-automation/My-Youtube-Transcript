'use server'

import { revalidatePath } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'

export async function rerunJob(
  jobId: string
): Promise<{ error: string } | { jobId: string }> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: original, error: fetchError } = await supabase
    .from('scrape_jobs')
    .select('channel_id, job_type, date_from, date_to, user_id')
    .eq('id', jobId)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !original) return { error: 'Job not found' }

  const { data: newJob, error: insertError } = await supabase
    .from('scrape_jobs')
    .insert({
      user_id: user.id,
      channel_id: original.channel_id,
      job_type: original.job_type,
      date_from: original.date_from,
      date_to: original.date_to,
      status: 'pending',
    })
    .select('id')
    .single()

  if (insertError) return { error: insertError.message }

  revalidatePath('/jobs')
  return { jobId: newJob.id }
}
