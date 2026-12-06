"""Integration checks for admin-only user administration and role assignment."""
import os
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from app.auth.utils import create_access_token, get_password_hash
from app.database import SessionLocal
from app.main import app
from app.models import User, UserRole


class AdminAccessTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.db = SessionLocal()
        self.emails = [
            "admin-access-test-admin@example.com",
            "admin-access-test-other-admin@example.com",
            "admin-access-test-user@example.com",
            "admin-access-test-created@example.com",
            "admin-access-test-created-admin@example.com",
        ]
        self.db.query(User).filter(User.email.in_(self.emails)).delete(synchronize_session=False)
        self.admin = User(
            full_name="Admin Access Test",
            email=self.emails[0],
            hashed_password=get_password_hash("test-password"),
            role=UserRole.ADMIN,
            is_active=True,
            is_verified=True,
        )
        self.regular_admin = User(
            full_name="Second Test Admin",
            email=self.emails[1],
            hashed_password=get_password_hash("test-password"),
            role=UserRole.ADMIN,
            is_active=True,
            is_verified=True,
        )
        self.regular_user = User(
            full_name="Regular Test User",
            email=self.emails[2],
            hashed_password=get_password_hash("test-password"),
            role=UserRole.USER,
            is_active=True,
            is_verified=True,
        )
        self.db.add_all([self.admin, self.regular_admin, self.regular_user])
        self.db.commit()
        self.admin_id = self.admin.id
        self.other_admin_id = self.regular_admin.id
        self.user_id = self.regular_user.id
        self.admin_headers = {"Authorization": f"Bearer {create_access_token(self.admin_id)}"}
        self.user_headers = {"Authorization": f"Bearer {create_access_token(self.user_id)}"}

    def tearDown(self):
        self.db.query(User).filter(User.email.in_(self.emails)).delete(synchronize_session=False)
        self.db.commit()
        self.db.close()
        self.client.close()

    def test_only_admin_can_list_create_or_delete_users(self):
        self.assertEqual(self.client.get("/api/users/admin", headers=self.user_headers).status_code, 403)
        self.assertEqual(
            self.client.post("/api/users/admin", headers=self.user_headers, json={
                "full_name": "Blocked", "email": self.emails[3], "password": "test-password",
                "role": "ADMIN",
            }).status_code,
            403,
        )
        self.assertEqual(
            self.client.delete(f"/api/users/admin/{self.user_id}", headers=self.user_headers).status_code,
            403,
        )

    def test_admin_can_create_and_delete_only_standard_users(self):
        listing = self.client.get("/api/users/admin", headers=self.admin_headers)
        self.assertEqual(listing.status_code, 200, listing.text)
        self.assertTrue(any(item["email"] == self.emails[2] for item in listing.json()))

        with patch("app.services.email_service.send_verification_email", return_value=True):
            created = self.client.post(
                "/api/users/admin",
                headers=self.admin_headers,
                json={
                    "full_name": "Created Test User",
                    "email": self.emails[3],
                    "password": "test-password",
                    "role": "USER",
                },
            )
        self.assertEqual(created.status_code, 201, created.text)
        self.assertEqual(created.json()["role"], "USER")
        self.assertFalse(created.json()["is_verified"])
        self.assertEqual(self.client.delete(f"/api/users/admin/{created.json()['id']}", headers=self.admin_headers).status_code, 204)

        with patch("app.services.email_service.send_verification_email", return_value=True):
            created_admin = self.client.post(
                "/api/users/admin",
                headers=self.admin_headers,
                json={
                    "full_name": "Created Test Admin",
                    "email": self.emails[4],
                    "password": "test-password",
                    "role": "ADMIN",
                },
            )
        self.assertEqual(created_admin.status_code, 201, created_admin.text)
        self.assertEqual(created_admin.json()["role"], "ADMIN")
        self.assertEqual(self.client.delete(f"/api/users/admin/{created_admin.json()['id']}", headers=self.admin_headers).status_code, 403)
        self.assertEqual(self.client.delete(f"/api/users/admin/{self.admin_id}", headers=self.admin_headers).status_code, 403)
        self.assertEqual(self.client.delete(f"/api/users/admin/{self.other_admin_id}", headers=self.admin_headers).status_code, 403)

    def test_only_master_admin_can_create_admin(self):
        other_admin_headers = {"Authorization": f"Bearer {create_access_token(self.other_admin_id)}"}
        with patch("app.routers.users.settings.MASTER_ADMIN_EMAIL", self.emails[0]):
            # Non-master admin attempt to create an admin should fail with 403
            res = self.client.post(
                "/api/users/admin",
                headers=other_admin_headers,
                json={
                    "full_name": "Unauthorized Admin Attempt",
                    "email": self.emails[4],
                    "password": "test-password",
                    "role": "ADMIN",
                },
            )
            self.assertEqual(res.status_code, 403)
            self.assertIn("Only the designated master admin", res.json()["detail"])

            # Master admin attempt should succeed
            with patch("app.services.email_service.send_verification_email", return_value=True):
                success_res = self.client.post(
                    "/api/users/admin",
                    headers=self.admin_headers,
                    json={
                        "full_name": "Authorized Created Admin",
                        "email": self.emails[4],
                        "password": "test-password",
                        "role": "ADMIN",
                    },
                )
                self.assertEqual(success_res.status_code, 201)
                self.assertEqual(success_res.json()["role"], "ADMIN")


if __name__ == "__main__":
    unittest.main()
