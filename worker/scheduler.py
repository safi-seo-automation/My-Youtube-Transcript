from datetime import datetime, timedelta
from typing import List, Dict, Any
from database import get_active_channels_due_for_scrape, create_scrape_job

SCHEDULE_MAP = {
    'every_6h': timedelta(hours=6),
    'every_12h': timedelta(hours=12),
    'daily': timedelta(days=1),
    'weekly': timedelta(days=7)
}

def check_channels_for_scheduled_scrapes() -> List[Dict[str, Any]]:
    channels = get_active_channels_due_for_scrape()
    created_jobs = []
    
    now = datetime.now().astimezone()
    
    for channel in channels:
        last_scraped = channel.get('last_scraped_at')
        cron_schedule = channel.get('cron_schedule', 'daily')
        
        if cron_schedule not in SCHEDULE_MAP:
            cron_schedule = 'daily'
        
        interval = SCHEDULE_MAP[cron_schedule]
        
        if last_scraped:
            if isinstance(last_scraped, str):
                last_scraped_dt = datetime.fromisoformat(last_scraped.replace('Z', '+00:00'))
            else:
                last_scraped_dt = last_scraped
            
            if now - last_scraped_dt < interval:
                continue
        else:
            continue
        
        job = create_scrape_job(
            user_id=channel['user_id'],
            channel_id=channel['id'],
            job_type='scheduled'
        )
        created_jobs.append(job)
    
    return created_jobs