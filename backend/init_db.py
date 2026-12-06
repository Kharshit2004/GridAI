"""
GridAI Database Initialization Script
Creates all tables in the MySQL database.
Run this once to initialize the schema.
"""
import sys
import os

# Add backend root to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import Base, engine
from app.config import settings

# Import ALL models so Base knows about them
from app.models import (
    User, Household, Appliance, Solar, Battery, EV,
    EnergyData, Prediction, Alert, Optimization, GridData
)


def init_db():
    """Create all database tables."""
    print(f"Connecting to database: {settings.DB_NAME} at {settings.DB_HOST}:{settings.DB_PORT}")
    print(f"User: {settings.DB_USER}")
    print()

    try:
        print("Creating tables...")
        Base.metadata.create_all(bind=engine)
        print("All tables created successfully!")
        print()

        # List created tables
        from sqlalchemy import inspect
        inspector = inspect(engine)
        tables = inspector.get_table_names()
        print(f"Tables in '{settings.DB_NAME}' database:")
        for table in sorted(tables):
            cols = [col['name'] for col in inspector.get_columns(table)]
            print(f"  ✓ {table} ({len(cols)} columns): {', '.join(cols[:5])}{'...' if len(cols) > 5 else ''}")

    except Exception as e:
        print(f"ERROR creating tables: {e}")
        sys.exit(1)


if __name__ == "__main__":
    init_db()
