from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.db import get_db
from app.schemas import user as user_schema
from app.crud import user as user_crud
from typing import List
from fastapi.security import OAuth2PasswordRequestForm
from app.core import security
from app.database import models

router = APIRouter()

@router.post("/token", response_model=user_schema.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """
    Login with username and PIN.
    - Checks account lock status
    - Verifies PIN
    - Tracks failed attempts
    - Locks account after 5 failed attempts
    """
    # Use password field for PIN
    user = user_crud.verify_user_credentials(db, username=form_data.username, pin=form_data.password)
    
    # Generate Token
    access_token = security.create_access_token(
        data={"sub": user.username}
    )
    return {"access_token": access_token, "token_type": "bearer"}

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
def create_user(user: user_schema.UserCreate, db: Session = Depends(get_db)):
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
