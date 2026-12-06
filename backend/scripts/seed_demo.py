"""Fill a database with sample data (point KF_DB_PATH or DATABASE_URL at the target first)."""
from datetime import date

from sqlmodel import Session

from app.db import DATABASE_URL, engine, init_db
from app.services.demo import has_data, seed


def main() -> None:
    init_db()
    with Session(engine) as session:
        if has_data(session):
            print("Database already has data, skipping")
            return
        seed(session, date.today())
    print(f"Seeded sample data into {DATABASE_URL.split('@')[-1]}")


if __name__ == "__main__":
    main()
