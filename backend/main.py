
from fastapi import FastAPI
from database import engine
from sqlalchemy import text 
from routers.auth import router as auth_router
from routers.profile import router as profile_router
from routers.checkin import router as checkin_router
from routers.support_request import router as support_request_router

app = FastAPI(
    title="INVISIBLE API",
    description="Privacy-first community connection platform",
    version="1.0.0"
)

app.include_router(auth_router)
app.include_router(profile_router)
app.include_router(checkin_router)
app.include_router(support_request_router)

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

@app.get("/db-health")
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "connected",
            "database": "PostgreSQL"
        }

    except Exception as e:
        return {
            "status": "error",
            "message": str(e)
        }
