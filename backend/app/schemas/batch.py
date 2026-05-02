from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from decimal import Decimal
from .transaction import Transaction
from app.database.models import BatchStatus, BatchRowStatus

class BatchBase(BaseModel):
    source_wallet_id: int
    idempotency_key: Optional[str] = None

class BatchCreate(BatchBase):
    pass

class BatchItem(BaseModel):
    recipient_id: int
    amount: Decimal

class BatchExecute(BaseModel):
    pin: str
    items: List[BatchItem]

class BatchRow(BaseModel):
    id: int
    batch_id: int
    row_index: int
    recipient_id: int
    amount: Decimal
    status: BatchRowStatus
    transaction_id: Optional[int] = None
    error_message: Optional[str] = None

    class Config:
        from_attributes = True

class Batch(BatchBase):
    id: int
    user_id: int
    status: BatchStatus
    total_amount: Decimal
    item_count: int
    success_count: int
    failure_count: int
    last_processed_index: int
    timestamp: datetime
    rows: List[BatchRow] = []

    class Config:
        from_attributes = True

class BatchCompensationRequest(BaseModel):
    row_indices: List[int]
