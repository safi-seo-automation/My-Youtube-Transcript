import re
import time
from datetime import datetime, timedelta
from typing import Dict, Any

from database import (
    get_pending_jobs, update_job_status,
    upsert_video, insert_transcript, get_channel,
    update_channel_last_scraped,
)
from scraper import fetch_channel_videos, fetch_transcript


def _extract_youtube_video_id(url: str) -> str | None:
    patterns = [
        r'[?&]v=([a-zA-Z0-9_-]{11})',
        r'youtu\.be/([a-zA-Z0-9_-]{11})',
        r'/shorts/([a-zA-Z0-9_-]{11})',
        r'/embed/([a-zA-Z0-9_-]{11})',
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    return None


def process_single_video_job(job: Dict[str, Any]) -> None:
    job_id = job['id']
    user_id = job['user_id']
    video_url = job.get('video_url', '')

    youtube_video_id = _extract_youtube_video_id(video_url)
    if not youtube_video_id:
        update_job_status(job_id, 'failed', error_message='Could not extract video ID from URL')
        return

    update_job_status(job_id, 'in_progress', videos_found=1)

    video_uuid = upsert_video(
        video_id=youtube_video_id,
        title=youtube_video_id,
        user_id=user_id,
    )

    if not video_uuid:
        update_job_status(job_id, 'failed', error_message='Failed to save video record')
        return

    result = fetch_transcript(youtube_video_id)

    if result.success:
        insert_transcript(
            video_uuid=video_uuid,
            user_id=user_id,
            language=result.language,
            full_text=result.full_text,
            segments=result.segments,
            status='completed',
        )
        update_job_status(
            job_id, 'completed',
            videos_found=1, videos_scraped=1,
            completed_at=datetime.utcnow().isoformat(),
        )
    else:
        update_job_status(
            job_id, 'failed',
            videos_found=1, videos_scraped=0,
            error_message=result.error_message,
            completed_at=datetime.utcnow().isoformat(),
        )


def process_channel_job(job: Dict[str, Any]) -> None:
    job_id = job['id']
    channel_id = job['channel_id']
    date_from = job.get('date_from')
    date_to = job.get('date_to')

    channel = get_channel(channel_id)
    if not channel:
        update_job_status(job_id, 'failed', error_message='Channel not found')
        return

    channel_url = channel['channel_url']
    user_id = channel['user_id']

    start_dt = datetime.fromisoformat(str(date_from)) if date_from else None
    end_dt = datetime.fromisoformat(str(date_to)) if date_to else None

    # Make single-day ranges inclusive: treat end of day as midnight next day
    if start_dt and end_dt and start_dt.date() == end_dt.date():
        end_dt = end_dt + timedelta(days=1)

    videos = fetch_channel_videos(channel_url, start_dt, end_dt)
    update_job_status(job_id, 'in_progress', videos_found=len(videos))

    videos_scraped = 0
    errors = []

    for video in videos:
        video_uuid = upsert_video(
            video_id=video.video_id,
            title=video.title,
            channel_id=channel_id,
            published_at=video.published,
            thumbnail_url=video.thumbnail_url,
        )

        time.sleep(2)  # be polite to YouTube

        result = fetch_transcript(video.video_id)

        if result.success and video_uuid:
            insert_transcript(
                video_uuid=video_uuid,
                user_id=user_id,
                language=result.language,
                full_text=result.full_text,
                segments=result.segments,
                status='completed',
            )
            videos_scraped += 1
        else:
            errors.append(f"{video.video_id}: {result.error_message}")

        update_job_status(job_id, 'in_progress', videos_scraped=videos_scraped)

    update_channel_last_scraped(channel_id)

    import json
    error_message = json.dumps(errors) if errors else None
    update_job_status(
        job_id, 'completed',
        videos_scraped=videos_scraped,
        error_message=error_message,
        completed_at=datetime.utcnow().isoformat(),
    )


def process_job(job: Dict[str, Any]) -> None:
    job_id = job['id']
    job_type = job.get('job_type', '')

    update_job_status(job_id, 'in_progress')

    try:
        if job_type == 'single_video':
            process_single_video_job(job)
        elif job_type in ('date_range', 'scheduled'):
            process_channel_job(job)
        else:
            update_job_status(job_id, 'failed', error_message=f'Unknown job type: {job_type}')
    except Exception as e:
        update_job_status(job_id, 'failed', error_message=str(e))


def run_job_processor():
    """Process all pending jobs once. Called by APScheduler on an interval."""
    jobs = get_pending_jobs()
    for job in jobs:
        try:
            process_job(job)
        except Exception as e:
            update_job_status(job['id'], 'failed', error_message=str(e))
