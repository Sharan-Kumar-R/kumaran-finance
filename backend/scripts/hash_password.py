"""Print an APP_USERS entry for a username and password: uv run python -m scripts.hash_password <username>"""
import getpass
import sys

from app.auth import hash_password


def main() -> None:
    username = sys.argv[1] if len(sys.argv) > 1 else input("Username: ")
    password = getpass.getpass("Password: ")
    print(f"{username.strip().lower()}:{hash_password(password)}")


if __name__ == "__main__":
    main()
