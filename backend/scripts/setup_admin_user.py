"""
GridAI Master Admin Setup Script
Creates or promotes a user to ADMIN with verified and active status,
and updates backend/.env with MASTER_ADMIN_EMAIL so only they can create new admins.
"""
import sys
import os
import argparse
from pathlib import Path

# Add backend root to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.database import SessionLocal
from app.models import User, UserRole
from app.auth.utils import get_password_hash


def update_env_file(email: str):
    env_path = Path(__file__).resolve().parent.parent / ".env"
    if not env_path.exists():
        env_example = Path(__file__).resolve().parent.parent / ".env.example"
        if env_example.exists():
            env_path.write_text(env_example.read_text())
        else:
            env_path.touch()

    content = env_path.read_text()
    lines = content.splitlines()
    found = False
    new_lines = []
    for line in lines:
        if line.startswith("MASTER_ADMIN_EMAIL="):
            new_lines.append(f"MASTER_ADMIN_EMAIL={email.strip().lower()}")
            found = True
        else:
            new_lines.append(line)

    if not found:
        new_lines.append(f"\n# Master Admin (the only admin authorized to create new admins)\nMASTER_ADMIN_EMAIL={email.strip().lower()}")

    env_path.write_text("\n".join(new_lines) + "\n")
    print(f"✓ Updated backend/.env with MASTER_ADMIN_EMAIL={email.strip().lower()}")


def setup_admin(email: str, password: str, full_name: str = "Master Admin"):
    email = email.strip().lower()
    db = SessionLocal()
    try:
        user = db.query(User).filter_by(email=email).first()
        if not user:
            user = User(
                full_name=full_name,
                email=email,
                hashed_password=get_password_hash(password),
                role=UserRole.ADMIN,
                is_active=True,
                is_verified=True,
            )
            db.add(user)
            db.commit()
            print(f"✓ Created new Master Admin account: {email}")
        else:
            user.role = UserRole.ADMIN
            user.hashed_password = get_password_hash(password)
            user.is_active = True
            user.is_verified = True
            db.commit()
            print(f"✓ Updated and promoted existing account to Master Admin: {email}")

        update_env_file(email)
        print("✓ All setup completed successfully!")
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Create or promote a GridAI Master Admin user.")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--password", required=True, help="Admin account password")
    parser.add_argument("--name", default="Master Admin", help="Full name (default: Master Admin)")
    args = parser.parse_args()

    setup_admin(args.email, args.password, args.name)
