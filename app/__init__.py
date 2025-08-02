"""
CivicTrack - A civic issue tracking system
"""

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

app = FastAPI(title="CivicTrack", description="A civic issue tracking system")

# Mount static files
app.mount("/static", StaticFiles(directory="app/static"), name="static")