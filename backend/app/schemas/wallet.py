from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
from app.database.models import WalletStatus

class WalletBase(BaseModel):
    pass

class WalletCreate(WalletBase):
    user_id: Optional[int] = None

class Wallet(WalletBase):
    id: int
    user_id: int
    balance: Decimal
    status: WalletStatus

    class Config:
        from_attributes = True

class WalletDeposit(BaseModel):
    amount: Decimal
