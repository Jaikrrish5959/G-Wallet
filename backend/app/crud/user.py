import logging
from decimal import Decimal
from sqlalchemy.orm import Session
from app.database.models import User, Wallet
from app.schemas.user import UserCreate
from app.core.security import (
    get_password_hash, 
    verify_password, 
    validate_pin_strength,
    check_pin_history,
    record_pin_change,
    reset_failed_login,
    record_failed_login
)
from fastapi import HTTPException
from datetime import datetime, timezone

logger = logging.getLogger("g-wallet")

def get_user(db: Session, user_id: int):
    return db.query(User).filter(User.id == user_id).first()

def create_user(db: Session, user: UserCreate):
    # Validate PIN strength
    is_valid, error_msg = validate_pin_strength(user.pin)
    if not is_valid:
        raise HTTPException(status_code=400, detail=error_msg)
    
    # Hash the PIN
    pin_hash = get_password_hash(user.pin)
    
    # Create user with hashed PIN
    db_user = User(
        username=user.username, 
        email=user.email,
        pin_hash=pin_hash,
        failed_login_attempts=0,
        account_locked=False
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    # Record initial PIN in history
    record_pin_change(db, db_user.id, pin_hash)
    
    # Create associated wallet
    db_wallet = Wallet(user_id=db_user.id, balance=Decimal("0.00"))
    db.add(db_wallet)
    db.commit()
    db.refresh(db_user)
    
    logger.info("User created", extra={"username": user.username, "user_id": db_user.id})
    return db_user

def get_users(db: Session, skip: int = 0, limit: int = 100):
    return db.query(User).offset(skip).limit(limit).all()

def get_user_by_username(db: Session, username: str):
    return db.query(User).filter(User.username == username).first()

def verify_user_credentials(db: Session, username: str, pin: str):
    """
    Verify user credentials with account lock checking and failed attempt tracking.
    Returns user if successful, raises HTTPException otherwise.
    """
    user = get_user_by_username(db, username)
    if not user:
        logger.warning("Login failed: unknown username", extra={"username": username})
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check if account is locked
    if user.account_locked:
        logger.warning("Login failed: account locked", extra={"username": username})
        raise HTTPException(status_code=403, detail="Account locked due to too many failed attempts. Contact support.")
    
    # Verify PIN
    if not verify_password(pin, user.pin_hash):
        # Record failed attempt
        attempts = record_failed_login(db, user.id)
        remaining = 5 - attempts
        
        logger.warning("Login failed: invalid PIN", extra={
            "username": username,
            "failed_attempts": attempts,
            "remaining": remaining
        })
        
        if remaining > 0:
            raise HTTPException(
                status_code=401, 
                detail=f"Invalid credentials. {remaining} attempts remaining before account lock."
            )
        else:
            raise HTTPException(
                status_code=403, 
                detail="Account locked due to too many failed attempts. Contact support."
            )
    
    # Successful login - reset failed attempts
    reset_failed_login(db, user.id)
    logger.info("Login successful", extra={"username": username})
    return user

def change_pin(db: Session, user_id: int, old_pin: str, new_pin: str):
    """
    Change user PIN with validation.
    """
    user = get_user(db, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Verify old PIN
    if not verify_password(old_pin, user.pin_hash):
        raise HTTPException(status_code=401, detail="Invalid current PIN")
    
    # Validate new PIN strength
    is_valid, error_msg = validate_pin_strength(new_pin)
    if not is_valid:
        raise HTTPException(status_code=400, detail=error_msg)
    
    # Check PIN history
    if check_pin_history(db, user_id, new_pin):
        raise HTTPException(
            status_code=400, 
            detail="Cannot reuse one of your last 3 PINs. Please choose a different PIN."
        )
    
    # Update PIN
    new_pin_hash = get_password_hash(new_pin)
    user.pin_hash = new_pin_hash
    user.last_pin_change = datetime.now(timezone.utc)
    db.commit()
    
    # Record in history
    record_pin_change(db, user_id, new_pin_hash)
    
    return user
