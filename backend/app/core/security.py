from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import jwt
from passlib.context import CryptContext
from fastapi.security import OAuth2PasswordBearer
from fastapi import Depends, HTTPException, status
from pydantic import BaseModel
from app.core.config import settings

# Configuration from centralized settings
ALGORITHM = "HS256"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

def verify_password(plain_password, hashed_password):
    # Ensure password is a string
    plain_password_str = str(plain_password)[:72]
    return pwd_context.verify(plain_password_str, hashed_password)

def get_password_hash(password):
    # Ensure password is a string and limit to 72 bytes for bcrypt
    password_str = str(password)[:72]
    return pwd_context.hash(password_str)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_expire_minutes)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.secret_key, algorithm=ALGORITHM)
    return encoded_jwt

def create_refresh_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_expire_days)
    to_encode.update({"exp": expire, "type": "refresh"})
    encoded_jwt = jwt.encode(to_encode, settings.secret_key, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
        token_data = TokenData(username=username)
    except jwt.JWTError:
        raise credentials_exception
    # In a real app, you'd fetch the user from DB here to ensure they still exist
    return token_data

# PIN Validation Functions
def validate_pin_strength(pin: str) -> tuple[bool, str]:
    """
    Validates PIN strength according to policy:
    - Minimum length 4 characters
    - Must contain only numeric digits (0-9)
    - Must be a positive number (non-negative)
    Returns: (is_valid, error_message)
    """
    if len(pin) < 4:
        return False, "PIN must be at least 4 characters long"
    
    # Check if PIN contains only digits
    if not pin.isdigit():
        return False, "PIN must contain only numeric digits (0-9)"
    
    # Check if PIN is non-negative (already guaranteed by isdigit(), but explicit check)
    try:
        pin_value = int(pin)
        if pin_value < 0:
            return False, "PIN must be a non-negative number"
    except ValueError:
        return False, "PIN must be a valid number"
    
    return True, ""

def check_pin_history(db, user_id: int, new_pin: str) -> bool:
    """
    Check if the new PIN has been used in the last 3 PIN changes.
    Returns True if PIN is reused (invalid), False if it's new (valid)
    """
    from app.database.models import PINHistory
    
    recent_pins = db.query(PINHistory)\
        .filter(PINHistory.user_id == user_id)\
        .order_by(PINHistory.changed_at.desc())\
        .limit(3)\
        .all()
    
    for history_entry in recent_pins:
        if verify_password(new_pin, history_entry.pin_hash):
            return True  # PIN is reused
    
    return False  # PIN is new

def record_pin_change(db, user_id: int, pin_hash: str):
    """Record a PIN change in history"""
    from app.database.models import PINHistory
    
    pin_history_entry = PINHistory(
        user_id=user_id,
        pin_hash=pin_hash,
        changed_at=datetime.now(timezone.utc)
    )
    db.add(pin_history_entry)
    db.commit()

def lock_account(db, user_id: int):
    """Lock user account after too many failed attempts"""
    from app.database.models import User
    
    user = db.query(User).filter(User.id == user_id).first()
    if user:
        user.account_locked = True
        db.commit()

def unlock_account(db, user_id: int):
    """Unlock user account (admin function)"""
    from app.database.models import User
    
    user = db.query(User).filter(User.id == user_id).first()
    if user:
        user.account_locked = False
        user.failed_login_attempts = 0
        db.commit()

def record_failed_login(db, user_id: int) -> int:
    """
    Increment failed login attempts.
    Returns the new count of failed attempts.
    """
    from app.database.models import User
    
    user = db.query(User).filter(User.id == user_id).first()
    if user:
        user.failed_login_attempts += 1
        attempts = user.failed_login_attempts
        db.commit()
        
        # Lock account if 5 or more failed attempts
        if attempts >= 5:
            lock_account(db, user_id)
        
        return attempts
    return 0

def reset_failed_login(db, user_id: int):
    """Reset failed login attempts on successful login"""
    from app.database.models import User
    
    user = db.query(User).filter(User.id == user_id).first()
    if user:
        user.failed_login_attempts = 0
        db.commit()
