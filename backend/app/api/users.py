from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from app.database.db import get_db
from app.schemas import user as user_schema
from app.crud import user as user_crud
from typing import List
from fastapi.security import OAuth2PasswordRequestForm
from app.core import security
from app.database import models
from app.core.config import settings
from datetime import datetime, timezone, timedelta
from app.database.models import RefreshToken
from jose import jwt

router = APIRouter()

@router.post("/token", response_model=user_schema.Token)
def login_for_access_token(request: Request, form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """
    Login with username and PIN.
    - Checks account lock status
    - Verifies PIN
    - Tracks failed attempts
    - Locks account after 5 failed attempts
    """
    # Use password field for PIN
    user = user_crud.verify_user_credentials(db, username=form_data.username, pin=form_data.password)
    
    # Generate Access Token
    access_token = security.create_access_token(
        data={"sub": user.username}
    )
    
    # Generate Refresh Token
    refresh_token = security.create_refresh_token(
        data={"sub": user.username}
    )
    
    # Store refresh token hash in DB
    token_hash = security.get_password_hash(refresh_token)
    db_refresh = RefreshToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_expire_days),
        revoked=False
    )
    db.add(db_refresh)
    db.commit()
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "refresh_token": refresh_token
    }

@router.post("/auth/refresh")
def refresh_access_token(request: Request, db: Session = Depends(get_db)):
    """
    Accept a refresh token, validate it, and return a new access token.
    """
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing refresh token")
    
    refresh_token = auth_header.split(" ")[1]
    
    try:
        payload = jwt.decode(refresh_token, settings.secret_key, algorithms=["HS256"])
        username = payload.get("sub")
        token_type = payload.get("type")
        
        if not username or token_type != "refresh":
            raise HTTPException(status_code=401, detail="Invalid refresh token")
        
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")
    
    # Verify user exists
    user = user_crud.get_user_by_username(db, username=username)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    # Check if any valid (non-revoked) refresh token exists for this user
    valid_tokens = db.query(RefreshToken).filter(
        RefreshToken.user_id == user.id,
        RefreshToken.revoked == False,
        RefreshToken.expires_at > datetime.now(timezone.utc)
    ).all()
    
    if not valid_tokens:
        raise HTTPException(status_code=401, detail="Refresh token has been revoked")
    
    # Issue new access token
    new_access_token = security.create_access_token(data={"sub": username})
    return {"access_token": new_access_token, "token_type": "bearer"}

@router.post("/auth/logout")
def logout(db: Session = Depends(get_db), current_user: security.TokenData = Depends(security.get_current_user)):
    """Revoke all refresh tokens for the current user."""
    user = user_crud.get_user_by_username(db, username=current_user.username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user.id,
        RefreshToken.revoked == False
    ).update({"revoked": True})
    db.commit()
    
    return {"message": "Logged out successfully"}

@router.get("/me", response_model=user_schema.User)
def read_user_me(
    db: Session = Depends(get_db),
    current_user: security.TokenData = Depends(security.get_current_user)
):
    """Get current authenticated user's information"""
    user = user_crud.get_user_by_username(db, username=current_user.username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.post("/", response_model=user_schema.User)
def create_user(request: Request, user: user_schema.UserCreate, db: Session = Depends(get_db)):
    """
    Register a new user with PIN authentication.
    - Validates PIN strength (min 4 chars, 2 character types)
    - Hashes PIN securely
    - Creates user and initial wallet
    """
    # Check if username already exists
    existing_user = user_crud.get_user_by_username(db, username=user.username)
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    return user_crud.create_user(db=db, user=user)

@router.get("/", response_model=List[user_schema.User])
def read_users(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """Get list of all users (admin endpoint - should add authorization)"""
    users = user_crud.get_users(db, skip=skip, limit=limit)
    return users

@router.post("/change-pin")
def change_user_pin(
    pin_change: user_schema.PINChange,
    db: Session = Depends(get_db),
    current_user: security.TokenData = Depends(security.get_current_user)
):
    """
    Change user's PIN.
    - Verifies old PIN
    - Validates new PIN strength
    - Checks PIN history (prevents reuse of last 3 PINs)
    """
    user = user_crud.get_user_by_username(db, username=current_user.username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_crud.change_pin(db, user.id, pin_change.old_pin, pin_change.new_pin)
    
    return {"message": "PIN changed successfully"}
