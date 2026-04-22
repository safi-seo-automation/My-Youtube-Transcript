from fastapi import FastAPI
from contextlib import asynccontextmanager
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from processor import run_job_processor
from scheduler import check_channels_for_scheduled_scrapes
from config import WORKER_POLL_INTERVAL
import asyncio
import threading

scheduler = AsyncIOScheduler()

@asynccontextmanager
async def lifespan(app: FastAPI):
    scheduler.add_job(run_job_processor, 'interval', seconds=WORKER_POLL_INTERVAL, id='job_processor')
    scheduler.add_job(check_channels_for_scheduled_scrapes, 'interval', minutes=5, id='scheduler')
    scheduler.start()
    yield

app = FastAPI(lifespan=lifespan)

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.post("/scrape/trigger")
async def trigger_scrape():
    run_job_processor()
    return {"status": "triggered"}