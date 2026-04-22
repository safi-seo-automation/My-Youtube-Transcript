import re
from datetime import datetime, timedelta
from typing import Optional, List
import scrapetube
from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api._errors import TranscriptsDisabled, NoTranscriptFound, VideoUnavailable
from models import VideoInfo, TranscriptResult


def parse_relative_date(text: Optional[str]) -> Optional[datetime]:
    if not text:
        return None
    text = text.lower().strip()
    match = re.search(r'(\d+)\s*(second|minute|hour|day|week|month|year)s?\s*ago', text)
    if not match:
        return None
    amount = int(match.group(1))
    unit = match.group(2)
    now = datetime.now()
    delta_map = {
        'second': timedelta(seconds=amount),
        'minute': timedelta(minutes=amount),
        'hour': timedelta(hours=amount),
        'day': timedelta(days=amount),
        'week': timedelta(weeks=amount),
        'month': timedelta(days=amount * 30),
        'year': timedelta(days=amount * 365),
    }
    return now - delta_map.get(unit, timedelta(0))


def fetch_channel_videos(
    channel_url: str,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> List[VideoInfo]:
    """Fetch videos from a channel URL, optionally filtered by date range."""

    # Determine how to call scrapetube
    channel_id_match = re.search(r'/channel/([a-zA-Z0-9_-]+)', channel_url)
    handle_match = re.search(r'youtube\.com/@([a-zA-Z0-9_.%-]+)', channel_url)

    if channel_id_match:
        videos_gen = scrapetube.get_channel(
            channel_id=channel_id_match.group(1), sort_by='newest'
        )
    elif handle_match:
        videos_gen = scrapetube.get_channel(
            channel_url=f"https://www.youtube.com/@{handle_match.group(1)}",
            sort_by='newest',
        )
    else:
        # Fall back: pass full URL and hope scrapetube handles it
        videos_gen = scrapetube.get_channel(channel_url=channel_url, sort_by='newest')

    videos: List[VideoInfo] = []

    for video in videos_gen:
        video_id = video.get('videoId')
        if not video_id:
            continue

        title = ''
        title_obj = video.get('title', {})
        if isinstance(title_obj, dict):
            title = title_obj.get('simpleText', '') or (
                title_obj.get('runs', [{}])[0].get('text', '')
            )

        published_text = None
        published_dt = None
        if 'publishedTimeText' in video:
            published_text = video['publishedTimeText'].get('simpleText')
            published_dt = parse_relative_date(published_text)

        # Stop iterating once we pass the start_date (channel is newest-first)
        if start_date and published_dt and published_dt < start_date:
            break

        # Skip videos newer than end_date
        if end_date and published_dt and published_dt > end_date:
            continue

        thumbnail_url = None
        thumbnails = video.get('thumbnail', {}).get('thumbnails', [])
        if thumbnails:
            thumbnail_url = thumbnails[-1].get('url')

        videos.append(VideoInfo(
            video_id=video_id,
            title=title or video_id,
            published=published_dt.strftime('%Y-%m-%dT%H:%M:%S') if published_dt else None,
            published_text=published_text,
            thumbnail_url=thumbnail_url,
        ))

    return videos


def fetch_transcript(video_id: str) -> TranscriptResult:
    """Fetch transcript for a single YouTube video ID."""
    try:
        api = YouTubeTranscriptApi()
        fetched = api.fetch(video_id)

        segments = []
        full_text_parts = []

        for snippet in fetched:
            # v1.x: snippet is a FetchedTranscriptSnippet with .text / .start / .duration
            text = snippet.text if hasattr(snippet, 'text') else snippet.get('text', '')
            start = snippet.start if hasattr(snippet, 'start') else snippet.get('start', 0)
            duration = snippet.duration if hasattr(snippet, 'duration') else snippet.get('duration', 0)
            segments.append({'text': text, 'start': start, 'duration': duration})
            full_text_parts.append(text)

        language = 'en'
        if hasattr(fetched, 'language'):
            language = fetched.language or 'en'
        elif hasattr(fetched, 'language_code'):
            language = fetched.language_code or 'en'

        return TranscriptResult(
            video_id=video_id,
            language=language,
            full_text=' '.join(full_text_parts),
            segments=segments,
            success=True,
        )

    except TranscriptsDisabled:
        return TranscriptResult(video_id=video_id, language='en', full_text='', segments=[], success=False, error_message='Transcripts disabled for this video')
    except NoTranscriptFound:
        return TranscriptResult(video_id=video_id, language='en', full_text='', segments=[], success=False, error_message='No transcript found for this video')
    except VideoUnavailable:
        return TranscriptResult(video_id=video_id, language='en', full_text='', segments=[], success=False, error_message='Video unavailable')
    except Exception as e:
        return TranscriptResult(video_id=video_id, language='en', full_text='', segments=[], success=False, error_message=str(e))
