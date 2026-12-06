import sys, os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from app.database import SessionLocal
from app.models import User, UserRole
from app.auth.utils import get_password_hash

email = os.getenv("SIMULATOR_EMAIL", "simulator@gridai.local")
password = os.getenv("SIMULATOR_PASSWORD", "Y041vc13mw")

db = SessionLocal()
u = db.query(User).filter_by(email=email).first()
if not u:
    u = User(
        full_name="GridAI Simulator",
        email=email,
        hashed_password=get_password_hash(password),
        role=UserRole.USER,
        is_active=True,
        is_verified=True
    )
    db.add(u)
    db.commit()
    print(f"Simulator user created: {email}")
elif u.role == UserRole.ADMIN:
    print(f"Skipping: {email} is an ADMIN account and cannot be overridden by the simulator script.")
else:
    u.hashed_password = get_password_hash(password)
    u.is_verified = True
    u.is_active = True
    db.commit()
    print(f"Simulator user verified and password synchronized: {email}")
db.close()
