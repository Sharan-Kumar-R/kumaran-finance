import pytest

def test_full_flow(client):
    b = client.post("/api/borrowers", json={"name": "Ravi", "phone": "9876543210"}).json()
    loan = client.post(
        "/api/loans",
        json={"borrower_id": b["id"], "principal": 50000, "interest_rate": 2, "start_date": "2026-01-01"},
    ).json()
    assert loan["summary"]["monthly_interest"] == 1000

    r = client.post(f"/api/loans/{loan['id']}/payments", json={"paid_on": "2026-02-01", "amount": 1000})
    assert r.status_code == 201

    detail = client.get(f"/api/loans/{loan['id']}").json()
    assert detail["schedule"][0]["state"] == "paid"
    assert len(detail["payments"]) == 1

    borrower = client.get(f"/api/borrowers/{b['id']}").json()
    assert borrower["loan_count"] == 1

    dash = client.get("/api/dashboard").json()
    assert dash["borrower_count"] == 1
    assert dash["total_given"] == 50000

    assert client.delete(f"/api/borrowers/{b['id']}").status_code == 204
    assert client.get(f"/api/loans/{loan['id']}").status_code == 404


def test_loan_for_missing_borrower_is_404(client):
    r = client.post("/api/loans", json={"borrower_id": 99, "principal": 1, "interest_rate": 1, "start_date": "2026-01-01"})
    assert r.status_code == 404


def test_mun_vatti_records_advance_interest(client):
    b = client.post("/api/borrowers", json={"name": "Selvi"}).json()
    loan = client.post(
        "/api/loans",
        json={"borrower_id": b["id"], "principal": 100000, "interest_rate": 2, "start_date": "2026-01-01", "advance_interest": True},
    ).json()
    detail = client.get(f"/api/loans/{loan['id']}").json()
    assert detail["payments"][0]["amount"] == 2000
    assert detail["schedule"][0]["state"] == "paid"


def test_debts_and_dashboard(client):
    r = client.post(
        "/api/debts",
        json={"lender": "SBI", "kind": "home", "principal": 1000000, "annual_rate": 8.5, "tenure_months": 240,
              "disbursed_on": "2024-01-05", "emi_start_date": "2024-02-05"},
    )
    assert r.status_code == 201
    debt = r.json()
    assert client.post(f"/api/debts/{debt['id']}/prepayments", json={"paid_on": "2025-01-01", "amount": 50000}).status_code == 201
    detail = client.get(f"/api/debts/{debt['id']}").json()
    assert len(detail["prepayments"]) == 1
    dash = client.get("/api/dashboard").json()
    assert dash["debt_count"] == 1
    assert dash["monthly_emi"] == pytest.approx(8678.23, abs=0.01)
    assert dash["net_monthly"] == pytest.approx(-8678.23, abs=0.01)


def test_extra_payment_clears_interest_then_reduces_principal(client):
    b = client.post("/api/borrowers", json={"name": "Kumar"}).json()
    loan = client.post(
        "/api/loans", json={"borrower_id": b["id"], "principal": 100000, "interest_rate": 2, "start_date": "2026-01-01"}
    ).json()
    r = client.post(
        f"/api/loans/{loan['id']}/payments",
        json={"paid_on": "2026-03-15", "amount": 26000, "kind": "interest", "split_extra": True},
    )
    assert r.status_code == 201
    parts = {p["kind"]: p["amount"] for p in r.json()}
    assert parts == {"interest": 6000, "principal": 20000}
    detail = client.get(f"/api/loans/{loan['id']}").json()
    assert detail["summary"]["principal_outstanding"] == 80000
    assert detail["summary"]["monthly_interest"] == 1600
    april = next(m for m in detail["schedule"] if m["period_start"] == "2026-04-01")
    assert april["interest_due"] == 1600


def test_plain_interest_payment_is_not_split(client):
    b = client.post("/api/borrowers", json={"name": "Devi"}).json()
    loan = client.post(
        "/api/loans", json={"borrower_id": b["id"], "principal": 50000, "interest_rate": 2, "start_date": "2026-01-01"}
    ).json()
    r = client.post(f"/api/loans/{loan['id']}/payments", json={"paid_on": "2026-01-20", "amount": 5000, "kind": "interest"})
    assert [p["kind"] for p in r.json()] == ["interest"]
