from pydantic import BaseModel, Field
from typing import Optional
from .wallet import Wallet

class UserBase(BaseModel):
    username: str
    email: str

class UserCreate(UserBase):
    pin: str = Field(..., min_length=4, description="User PIN (minimum 4 characters)")

class User(UserBase):
    id: int
    wallet: Optional[Wallet] = None
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    refresh_token: Optional[str] = None

class PINChange(BaseModel):
    old_pin: str = Field(..., min_length=4)
    new_pin: str = Field(..., min_length=4)
