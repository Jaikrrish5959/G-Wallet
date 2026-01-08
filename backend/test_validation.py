
import requests
import json
import sys
import uuid

BASE_URL = "http://localhost:4000"

def log(msg, status="INFO"):
    print(f"[{status}] {msg}")

def run_tests():
    # Setup: Login
    username = f"validator_{uuid.uuid4().hex[:6]}"
    pin = "1234"
    requests.post(f"{BASE_URL}/users/", json={"username": username, "email": f"{username}@test.com", "pin": pin})
    resp = requests.post(f"{BASE_URL}/users/token", data={"username": username, "password": pin})
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    
    # Get/Create Wallet
    resp = requests.get(f"{BASE_URL}/wallets/", headers=headers)
    wallets = resp.json()
    if not wallets:
        requests.post(f"{BASE_URL}/wallets/", headers=headers, json={"label": "Main"})
        wallet_id = requests.get(f"{BASE_URL}/wallets/", headers=headers).json()[0]["id"]
    else:
        wallet_id = wallets[0]["id"]
    
    # Funding
    requests.post(f"{BASE_URL}/wallets/{wallet_id}/deposit", headers=headers, json={"amount": 1000})

    # TEST 1: Negative Amount (Use VALID wallet ID for destination too)
    log("Test 1: Negative Amount (-10.0)")
    payload = {
        "from_wallet_id": wallet_id,
        "to_wallet_id": wallet_id, # Self, but amount check should hit first
        "amount": -10.0,
        "idempotency_key": str(uuid.uuid4()),
        "pin": pin
    }
    resp = requests.post(f"{BASE_URL}/transfer/", headers=headers, json=payload)
    if resp.status_code == 400 and "positive" in resp.text:
        log("PASS: Negative amount rejected.", "SUCCESS")
    else:
        log(f"FAIL: Expected 400 'positive', got {resp.status_code} {resp.text}", "FAIL")

    # TEST 2: Zero Amount
    log("Test 2: Zero Amount (0.0)")
    payload["amount"] = 0.0
    payload["idempotency_key"] = str(uuid.uuid4())
    resp = requests.post(f"{BASE_URL}/transfer/", headers=headers, json=payload)
    if resp.status_code == 400 and "positive" in resp.text:
        log("PASS: Zero amount rejected.", "SUCCESS")
    else:
        log(f"FAIL: Expected 400 'positive', got {resp.status_code} {resp.text}", "FAIL")

    # TEST 3: Self Transfer
    log("Test 3: Self Transfer")
    payload["amount"] = 10.0
    payload["to_wallet_id"] = wallet_id
    payload["idempotency_key"] = str(uuid.uuid4())
    resp = requests.post(f"{BASE_URL}/transfer/", headers=headers, json=payload)
    if resp.status_code == 400 and "same wallet" in resp.text:
        log("PASS: Self-transfer rejected.", "SUCCESS")
    else:
        log(f"FAIL: Expected 400 'same wallet', got {resp.status_code} {resp.text}", "FAIL")

if __name__ == "__main__":
    run_tests()
