from fastapi import APIRouter, Depends, HTTPException
from typing import List
from sqlalchemy.orm import Session
from app.database.db import get_db
from app.schemas import wallet as wallet_schema
from app.crud import wallet as wallet_crud
from app.core import security
from app.schemas import user as user_schema

router = APIRouter()

@router.get("/", response_model=List[wallet_schema.Wallet])
def list_user_wallets(
    db: Session = Depends(get_db),
    current_user: security.TokenData = Depends(security.get_current_user)
):
    """List all wallets owned by the authenticated user"""
    from app.crud import user as user_crud
    user = user_crud.get_user_by_username(db, username=current_user.username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return wallet_crud.get_wallets_by_user(db, user_id=user.id)


@router.post("/", response_model=wallet_schema.Wallet)
def create_wallet(
    wallet: wallet_schema.WalletCreate, 
    db: Session = Depends(get_db),
    current_user: security.TokenData = Depends(security.get_current_user)
):
    """Create a new wallet for the authenticated user"""
    from app.crud import user as user_crud
    user = user_crud.get_user_by_username(db, username=current_user.username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Force use of authenticated user ID
    wallet.user_id = user.id
    return wallet_crud.create_wallet(db=db, wallet=wallet)

@router.get("/{wallet_id}", response_model=wallet_schema.Wallet)
def read_wallet(
    wallet_id: int, 
    db: Session = Depends(get_db),
    current_user: security.TokenData = Depends(security.get_current_user)
):
    """Get wallet details - user can only access their own wallet"""
    from app.crud import user as user_crud
    user = user_crud.get_user_by_username(db, username=current_user.username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    db_wallet = wallet_crud.get_wallet(db, wallet_id=wallet_id)
    if db_wallet is None:
        raise HTTPException(status_code=404, detail="Wallet not found")
    
    # Check ownership
    if db_wallet.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access this wallet")
    
    return db_wallet

@router.get("/{wallet_id}/owner")
def get_wallet_owner(
    wallet_id: int,
    db: Session = Depends(get_db),
    current_user: security.TokenData = Depends(security.get_current_user)
):
    """
    Public lookup to verify recipient before transfer.
    Returns restricted info (username only).
    """
    db_wallet = wallet_crud.get_wallet(db, wallet_id=wallet_id)
    if not db_wallet:
        raise HTTPException(status_code=404, detail="Wallet not found")
    
    from app.crud import user as user_crud
    owner = user_crud.get_user(db, user_id=db_wallet.user_id)
    if not owner:
        return {"id": wallet_id, "owner_username": "Unknown"}
        
    return {"id": wallet_id, "owner_username": owner.username}

@router.post("/{wallet_id}/deposit", response_model=wallet_schema.Wallet)
def deposit(
    wallet_id: int, 
    deposit: wallet_schema.WalletDeposit, 
    db: Session = Depends(get_db),
    current_user: security.TokenData = Depends(security.get_current_user)
):
    """Deposit money to wallet - user can only deposit to their own wallet"""
    from app.crud import user as user_crud
    user = user_crud.get_user_by_username(db, username=current_user.username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check ownership before deposit
    db_wallet = wallet_crud.get_wallet(db, wallet_id=wallet_id)
    if not db_wallet:
        raise HTTPException(status_code=404, detail="Wallet not found")
    
    if db_wallet.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to deposit to this wallet")
    
    updated_wallet = wallet_crud.deposit_wallet(db, wallet_id=wallet_id, amount=deposit.amount)
    return updated_wallet
@router.post("/balances", response_model=List[wallet_schema.Wallet])
def read_wallets_balances(wallet_ids: List[int], db: Session = Depends(get_db)):
    return wallet_crud.get_wallets_balances(db, wallet_ids=wallet_ids)
