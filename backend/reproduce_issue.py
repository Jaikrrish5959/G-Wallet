
import requests
import json
import sys

BASE_URL = "http://localhost:4000"

def log(msg):
    print(f"[TEST] {msg}")

def run_test():
    # 1. Register User
    username = "repro_user_4"
    pin = "1234"
    payload = {
        "username": username,
        "email": f"{username}@test.com",
        "pin": pin
    }
    
    # Try register (ignore if exists)
    resp = requests.post(f"{BASE_URL}/users/", json=payload)
    if resp.status_code == 200:
        log(f"User {username} registered.")
    else:
        log(f"User registration status: {resp.status_code} (might already exist)")

    # 2. Login
    resp = requests.post(f"{BASE_URL}/users/token", data={"username": username, "password": pin})
    if resp.status_code != 200:
        log(f"Login failed: {resp.text}")
        return
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    log("Logged in.")

    # 3. Get/Create Wallet
    resp = requests.get(f"{BASE_URL}/wallets/", headers=headers)
    wallets = resp.json()
    if not wallets:
        resp = requests.post(f"{BASE_URL}/wallets/", headers=headers, json={"label": "Main"})
        wallet_id = resp.json()["id"]
        log(f"Created wallet {wallet_id}")
    else:
        wallet_id = wallets[0]["id"]
        log(f"Using wallet {wallet_id}")

    # 4. Deposit Money (Need funds for batch)
    requests.post(f"{BASE_URL}/wallets/{wallet_id}/deposit", headers=headers, json={"amount": 1000.0})
    log("Deposited 1000.0")

    # 5. Create Batch
    resp = requests.post(f"{BASE_URL}/batches/", headers=headers, json={"source_wallet_id": wallet_id})
    if resp.status_code != 200:
        log(f"Create Batch failed: {resp.text}")
        return
    batch_id = resp.json()["id"]
    log(f"Created Batch {batch_id}")

    # 6. Execute Dynamic Batch
    # Recipient: Let's assume user ID 1 exists (admin or first user). 
    # Or send to self (wallet_id) doesn't make sense for batch usually but maybe allowed?
    # Let's send to wallet_id (self) or create another user.
    # To be safe, let's create a second user.
    
    # Recipient User
    rec_username = "repro_rec_4"
    requests.post(f"{BASE_URL}/users/", json={"username": rec_username, "email": f"{rec_username}@test.com", "pin": "1234"})
    # Need recipient's wallet ID?
    # Actually batch dynamic takes `recipient_id` (User ID? Or Wallet ID?)
    # Frontend says: `<input type="number" class="rec-id" placeholder="User ID">`
    # Backend transaction_schema.TransactionCreate: `to_wallet_id`.
    # WAIT!
    # transaction_schema.TransactionCreate takes `to_wallet_id`.
    # The frontend prompts for "User ID".
    # Manual Batch Logic in index.html:
    # `recipient_id: parseInt(row.querySelector('.rec-id').value)`
    # Backend `execute_batch_dynamic`:
    # `item.recipient_id` matches `item.recipient_id` from payload.
    # `tx_data = TransactionCreate(..., to_wallet_id=item.recipient_id, ...)`
    #
    # PROBLEM: The schema expects `to_wallet_id`. The user is entering "User ID" (per placeholder)?
    # Or is the placeholder "Wallet ID"?
    # Let's look at index.html again.
    
    # If the user enters a User ID, but the backend treats it as Wallet ID, it might fail if Wallet ID doesn't exist.
    # But let's assume the user enters a Wallet ID.
    
    # Create recipient wallet to be sure.
    # Need to login as recipient to get their wallet ID.
    
    requests.post(f"{BASE_URL}/users/token", data={"username": rec_username, "password": "1234"})
    # ... actually let's just pick a wallet ID likely to exist, e.g. 1.
    # Or use the source wallet ID (self-transfer allowed?).
    rec_wallet_id = wallet_id 
    
    dynamic_payload = {
        "pin": pin,
        "items": [
            {"recipient_id": rec_wallet_id, "amount": 10.0},
            {"recipient_id": rec_wallet_id, "amount": 20.0}
        ]
    }
    
    log(f"Executing Batch {batch_id} with payload: {json.dumps(dynamic_payload)}")
    
    resp = requests.post(f"{BASE_URL}/batches/{batch_id}/execute-dynamic", headers=headers, json=dynamic_payload)
    
    log(f"Response Status: {resp.status_code}")
    log(f"Response Body: {resp.text}")

if __name__ == "__main__":
    run_test()
