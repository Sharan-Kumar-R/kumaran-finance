"""Fill a database with sample borrowers, loans and debts (use with KF_DB_PATH pointing at a demo file)."""
import random
from datetime import date

from dateutil.relativedelta import relativedelta
from sqlmodel import Session, select

from app.db import DB_PATH, engine, init_db
from app.models import Borrower, Debt, DebtKind, DebtPrepayment, Loan, Payment, PaymentKind


def main() -> None:
    init_db()
    today = date.today()
    with Session(engine) as session:
        if session.exec(select(Borrower)).first():
            print(f"{DB_PATH} already has data, skipping")
            return

        ravi = Borrower(name="Ravi Kumar", phone="9876543210", address="Tiruppur", notes="Textile shop")
        selvi = Borrower(name="Selvi Murugan", phone="9840012345", address="Erode")
        mani = Borrower(name="Mani Vegetables", phone="9003312345", address="Gandhi Market")
        lakshmi = Borrower(name="Lakshmi Ammal", phone="9443322110", address="Palladam")
        session.add_all([ravi, selvi, mani, lakshmi])
        session.flush()

        ravi_loan = Loan(borrower_id=ravi.id, principal=200000, interest_rate=2, start_date=today - relativedelta(months=8, days=4),
                         collateral="Pro-note", pronote_date=today - relativedelta(years=2, months=11))
        selvi_loan = Loan(borrower_id=selvi.id, principal=100000, interest_rate=1.5, start_date=today - relativedelta(months=6, days=10),
                          collateral="Gold chain 24g")
        mani_loan = Loan(borrower_id=mani.id, principal=30000, interest_rate=3, start_date=today - relativedelta(months=3, days=12),
                         collateral="Cheque")
        lakshmi_loan = Loan(borrower_id=lakshmi.id, principal=50000, interest_rate=2, start_date=today - relativedelta(months=4, days=2))
        session.add_all([ravi_loan, selvi_loan, mani_loan, lakshmi_loan])
        session.flush()

        payments = [
            *(Payment(loan_id=ravi_loan.id, paid_on=ravi_loan.start_date + relativedelta(months=m + 1), amount=4000) for m in range(5)),
            Payment(loan_id=ravi_loan.id, paid_on=today - relativedelta(days=20), amount=2000, note="GPay"),
            *(Payment(loan_id=selvi_loan.id, paid_on=selvi_loan.start_date + relativedelta(months=m + 1), amount=1500) for m in range(6)),
            Payment(loan_id=selvi_loan.id, paid_on=today - relativedelta(days=5), amount=50000, kind=PaymentKind.principal, note="Part principal"),
            *(Payment(loan_id=mani_loan.id, paid_on=mani_loan.start_date + relativedelta(months=m + 1), amount=900) for m in range(3)),
            Payment(loan_id=lakshmi_loan.id, paid_on=lakshmi_loan.start_date, amount=1000, note="Advance interest"),
        ]
        session.add_all(payments)

        rng = random.Random(7)
        names = ["Arun", "Bala", "Chitra", "Dinesh", "Ganesh", "Gowri", "Hari", "Indira", "Jaya", "Kannan", "Kavitha", "Karthik",
                 "Latha", "Madhan", "Meena", "Murugan", "Nandhini", "Palani", "Prabhu", "Priya", "Raja", "Ramesh", "Revathi",
                 "Sakthi", "Saravanan", "Senthil", "Shanthi", "Siva", "Suresh", "Tamil", "Uma", "Vasanth", "Vel", "Vijay",
                 "Vimala", "Yamuna", "Anand", "Bharathi", "Deepa", "Elango", "Geetha", "Kumar", "Mohan", "Pandi", "Selvam", "Valli"]
        places = ["Tiruppur", "Erode", "Avinashi", "Palladam", "Kangeyam", "Perundurai", "Dharapuram"]
        securities = [None, "Pro-note", "Gold chain", "Cheque", "Land document", "Gold ring", None]
        for i, first in enumerate(names):
            b = Borrower(name=f"{first} {rng.choice('KMRSVP')}.", phone=f"9{rng.randint(100000000, 999999999)}", address=rng.choice(places))
            session.add(b)
            session.flush()
            months = rng.randint(2, 30)
            loan = Loan(borrower_id=b.id, principal=rng.choice([20000, 25000, 50000, 75000, 100000, 150000, 200000, 300000]),
                        interest_rate=rng.choice([1, 1.5, 2, 2, 2, 2.5, 3]), start_date=today - relativedelta(months=months, days=rng.randint(0, 25)),
                        collateral=rng.choice(securities))
            session.add(loan)
            session.flush()
            paid_months = max(months - rng.choice([0, 0, 0, 1, 1, 2, 3, 5]), 0)
            monthly = loan.principal * loan.interest_rate / 100
            for m in range(paid_months):
                session.add(Payment(loan_id=loan.id, paid_on=loan.start_date + relativedelta(months=m + 1, days=rng.randint(0, 6)), amount=monthly))

        home = Debt(lender="SBI", kind=DebtKind.home, principal=2500000, annual_rate=8.5, tenure_months=240,
                    disbursed_on=today - relativedelta(years=3, days=5), emi_start_date=today - relativedelta(years=3) + relativedelta(months=1, days=-5))
        edu = Debt(lender="Indian Overseas Bank", kind=DebtKind.education, principal=600000, annual_rate=9.5, tenure_months=84,
                   disbursed_on=today - relativedelta(years=2, months=3), emi_start_date=today + relativedelta(years=1, months=2))
        car = Debt(lender="HDFC", kind=DebtKind.vehicle, principal=700000, annual_rate=9, tenure_months=60,
                   disbursed_on=today - relativedelta(months=18), emi_start_date=today - relativedelta(months=17))
        session.add_all([home, edu, car])
        session.flush()
        session.add(DebtPrepayment(debt_id=home.id, paid_on=today - relativedelta(months=10), amount=200000, note="Bonus"))
        session.commit()
        print(f"Seeded demo data into {DB_PATH}")


if __name__ == "__main__":
    main()
