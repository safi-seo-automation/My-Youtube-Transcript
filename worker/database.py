from supabase import create_client, Client
from config import SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
from typing import Optional, List, Dict, Any

_client: Optional[Client] = None


def get_db_client() -> Client:
    global _client
    if _client is None:
        _client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    return _client


def get_pending_jobs() -> List[Dict[str, Any]]:
    db = get_db_client()
    response = (
        db.table('scrape_jobs')
        .select('*')
        .eq('status', 'pending')
        .order('created_at')
        .limit(5)
        .execute()
    )
    return response.data or []


def update_job_status(
    job_id: str,
    status: str,
    videos_found: Optional[int] = None,
    videos_scraped: Optional[int] = None,
    error_message: Optional[str] = None,
    completed_at: Optional[str] = None,
):
    db = get_db_client()
    updates: Dict[str, Any] = {'status': status}
    if videos_found is not None:
        updates['videos_found'] = videos_found
    if videos_scraped is not None:
        updates['videos_scraped'] = videos_scraped
    if error_message is not None:
        updates['error_message'] = error_message
    if completed_at is not None:
        updates['completed_at'] = completed_at
    db.table('scrape_jobs').update(updates).eq('id', job_id).execute()


def upsert_video(
    video_id: str,
    title: str,
    channel_id: Optional[str] = None,
    published_at: Optional[str] = None,
    thumbnail_url: Optional[str] = None,
    user_id: Optional[str] = None,
) -> Optional[str]:
    """Upsert a video row and return its database UUID."""
    db = get_db_client()
    data: Dict[str, Any] = {
        'video_id': video_id,
        'title': title,
    }
    if channel_id is not None:
        data['channel_id'] = channel_id
    if published_at is not None:
        data['published_at'] = published_at
    if thumbnail_url is not None:
        data['thumbnail_url'] = thumbnail_url
    if user_id is not None:
        data['user_id'] = user_id

    response = db.table('videos').upsert(data, on_conflict='video_id').execute()
    if response.data:
        return response.data[0].get('id')

    # Fallback: look up by youtube video_id
    lookup = db.table('videos').select('id').eq('video_id', video_id).single().execute()
    return lookup.data.get('id') if lookup.data else None


def insert_transcript(
    video_uuid: str,
    user_id: str,
    language: str,
    full_text: str,
    segments: List[Dict[str, Any]],
    status: str = 'completed',
    error_message: Optional[str] = None,
):
    """Insert a transcript row. video_uuid is the UUID primary key of the videos table."""
    db = get_db_client()
    data: Dict[str, Any] = {
        'video_id': video_uuid,   # FK → videos.id (UUID)
        'user_id': user_id,
        'language': language,
        'full_text': full_text,
        'segments': segments,
        'status': status,
    }
    if error_message is not None:
        data['error_message'] = error_message
    db.table('transcripts').insert(data).execute()


def get_channel(channel_id: str) -> Optional[Dict[str, Any]]:
    db = get_db_client()
    response = db.table('channels').select('*').eq('id', channel_id).single().execute()
    return response.data


def update_channel_last_scraped(channel_id: str):
    db = get_db_client()
    db.table('channels').update({'last_scraped_at': 'now()'}).eq('id', channel_id).execute()


def create_scrape_job(
    user_id: str,
    channel_id: str,
    job_type: str,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
) -> Dict[str, Any]:
    db = get_db_client()
    data = {
        'user_id': user_id,
        'channel_id': channel_id,
        'job_type': job_type,
        'date_from': date_from,
        'date_to': date_to,
        'status': 'pending',
    }
    response = db.table('scrape_jobs').insert(data).execute()
    return response.data[0] if response.data else {}


def get_active_channels_due_for_scrape() -> List[Dict[str, Any]]:
    db = get_db_client()
    response = db.table('channels').select('*').eq('is_active', True).execute()
    return response.data or []
