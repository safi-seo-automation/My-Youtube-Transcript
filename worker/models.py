from dataclasses import dataclass
from typing import Optional, List, Dict, Any
from datetime import datetime

@dataclass
class VideoInfo:
    video_id: str
    title: str
    published: Optional[str]
    published_text: Optional[str]
    thumbnail_url: Optional[str] = None

@dataclass
class TranscriptResult:
    video_id: str
    language: str
    full_text: str
    segments: List[Dict[str, Any]]
    success: bool
    error_message: Optional[str] = None