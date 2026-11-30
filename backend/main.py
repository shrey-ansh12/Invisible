
from fastapi import FastAPI

app = FastAPI(
    title="INVISIBLE API",
    description="Privacy-first community connection platform",
    version="1.0.0"
)

@app.get("/")
def home():
    return {
        "message": "Welcome to INVISIBLE Backend!",
        "status": "running"
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }
