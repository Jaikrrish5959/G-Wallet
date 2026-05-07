from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from decimal import Decimal

class TransactionBase(BaseModel):
    from_wallet_id: int
    to_wallet_id: int
    amount: Decimal

class TransactionCreate(TransactionBase):
    idempotency_key: str
    batch_id: Optional[int] = None
    pin: str # Required for authorization

class Transaction(TransactionBase):
    id: int
    idempotency_key: str
    timestamp: datetime
    batch_id: Optional[int] = None

    class Config:
        from_attributes = True
