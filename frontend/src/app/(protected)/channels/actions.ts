'use server'

import { revalidatePath } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import type { CronSchedule } from '@/lib/types'

export async function addChannel(formData: FormData): Promise<{ error: string } | { success: string }> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const channel_url = formData.get('channel_url') as string
  const channel_name = formData.get('channel_name') as string
  const scheduleVal = formData.get('cron_schedule') as string
  const cron_schedule: CronSchedule | null = scheduleVal === 'none' || !scheduleVal ? null : scheduleVal as CronSchedule

  if (!channel_url || !channel_name) return { error: 'Channel URL and name are required' }

  const { error } = await supabase.from('channels').insert({
    user_id: user.id,
    channel_url,
    channel_name,
    cron_schedule,
    is_active: true,
  })

  if (error) {
    if (error.code === '23505') return { error: 'You already have a channel with this URL' }
    return { error: error.message }
  }

  revalidatePath('/channels')
  return { success: 'Channel added' }
}

export async function updateChannel(formData: FormData): Promise<{ error: string } | { success: string }> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const id = formData.get('id') as string
  const channel_url = formData.get('channel_url') as string
  const channel_name = formData.get('channel_name') as string
  const scheduleVal = formData.get('cron_schedule') as string
  const cron_schedule: CronSchedule | null = scheduleVal === 'none' || !scheduleVal ? null : scheduleVal as CronSchedule

  if (!id) return { error: 'Channel ID is required' }

  const { error } = await supabase
    .from('channels')
    .update({ channel_url, channel_name, cron_schedule })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/channels')
  return { success: 'Channel updated' }
}

export async function deleteChannel(channelId: string): Promise<{ error: string } | { success: string }> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('channels')
    .delete()
    .eq('id', channelId)
    .eq('user_id', user.id)

  if (error) {
    if (error.code === '23503') return { error: 'Cannot delete channel with existing jobs or videos' }
    return { error: error.message }
  }

  revalidatePath('/channels')
  return { success: 'Channel deleted' }
}

export async function toggleChannelActive(channelId: string, isActive: boolean): Promise<{ error: string } | { success: string }> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('channels')
    .update({ is_active: isActive })
    .eq('id', channelId)
    .eq('user_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/channels')
  return { success: 'Channel updated' }
}
