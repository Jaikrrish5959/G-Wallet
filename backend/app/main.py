from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import text
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.core.config import settings
from app.core.logging import setup_logging
from app.database import models, db
from app.database.db import get_db
from app.api import users, wallets, transfer, batch

# Initialize structured logging
setup_logging()

# Create tables (Alembic will handle this in production via migration)
models.Base.metadata.create_all(bind=db.engine)

app = FastAPI(title="G-Wallet Backend (Hardened)")

# Rate Limiter
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Enable CORS — restricted to configured frontend origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health check endpoint
@app.get("/health")
def health(db_session: Session = Depends(get_db)):
    db_session.execute(text("SELECT 1"))
    return {"status": "ok"}

app.include_router(users.router, prefix="/users", tags=["users"])
app.include_router(wallets.router, prefix="/wallets", tags=["wallets"])
app.include_router(transfer.router, prefix="/transfer", tags=["transfer"])
app.include_router(batch.router, prefix="/batches", tags=["batches"])
