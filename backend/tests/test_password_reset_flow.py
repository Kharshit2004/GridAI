"""End-to-end API tests for email password-reset link generation and use."""

import unittest
from urllib.parse import parse_qs, urlparse
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.auth import utils
from app.auth.router import get_db as auth_get_db
from app.auth.router import router as auth_router
from app.database import Base
from app.models import User


class PasswordResetFlowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.previous_smtp_user = utils.settings.SMTP_USER
        cls.previous_smtp_password = utils.settings.SMTP_PASSWORD
        utils.settings.SMTP_USER = "configured-test-smtp"
        utils.settings.SMTP_PASSWORD = "test-only-password"
        cls.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(
            cls.engine,
            tables=[User.__table__],
        )
        cls.Session = sessionmaker(bind=cls.engine, expire_on_commit=False)
        cls.app = FastAPI()
        cls.app.include_router(auth_router, prefix="/api/auth")

        def db_dependency():
            db = cls.Session()
            try:
                yield db
            finally:
                db.close()

        cls.app.dependency_overrides[auth_get_db] = db_dependency

    @classmethod
    def tearDownClass(cls):
        cls.engine.dispose()
        utils.settings.SMTP_USER = cls.previous_smtp_user
        utils.settings.SMTP_PASSWORD = cls.previous_smtp_password

    def setUp(self):
        db = self.Session()
        db.query(User).filter(User.email == "reset-flow@example.com").delete()
        db.add(User(
            full_name="Reset Test",
            email="reset-flow@example.com",
            hashed_password=utils.get_password_hash("oldpass123"),
            is_active=True,
            is_verified=True,
        ))
        db.commit()
        db.close()

    @patch("app.services.email_service.send_password_reset_email", return_value=True)
    def test_forgot_email_contains_usable_reset_link(self, send_email):
        with TestClient(self.app) as client:
            response = client.post(
                "/api/auth/forgot-password",
                json={"email": "reset-flow@example.com"},
            )

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(send_email.call_count, 1)
        reset_url = send_email.call_args.args[2]
        query = parse_qs(urlparse(reset_url).query)
        email = query["email"][0]
        token = query["token"][0]
        self.assertEqual(email, "reset-flow@example.com")
        self.assertIsNotNone(utils.decode_password_reset_token(token))

        with TestClient(self.app) as client:
            reset_response = client.post(
                "/api/auth/reset-password",
                json={
                    "email": email,
                    "token": token,
                    "new_password": "newpass456",
                },
            )
        self.assertEqual(reset_response.status_code, 200, reset_response.text)

        db = self.Session()
        try:
            user = db.query(User).filter_by(email=email).one()
            self.assertTrue(utils.verify_password("newpass456", user.hashed_password))
            self.assertIsNone(user.reset_token)
        finally:
            db.close()

    @patch("app.services.email_service.send_password_reset_email", return_value=False)
    def test_smtp_failure_is_reported_and_token_is_cleared(self, _send_email):
        with TestClient(self.app) as client:
            response = client.post(
                "/api/auth/forgot-password",
                json={"email": "reset-flow@example.com"},
            )

        self.assertEqual(response.status_code, 503)
        db = self.Session()
        try:
            user = db.query(User).filter_by(email="reset-flow@example.com").one()
            self.assertIsNone(user.reset_token)
        finally:
            db.close()


if __name__ == "__main__":
    unittest.main()
