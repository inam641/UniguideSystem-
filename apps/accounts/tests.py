from rest_framework.test import APITestCase
from django.urls import reverse

from apps.accounts.models import User


class AccountApiTests(APITestCase):
    def test_student_registration_and_email_login(self):
        registration = self.client.post(
            reverse("register"),
            {
                "email": "Student@Example.com",
                "full_name": "A Student",
                "password": "Strong-password-723!",
                "password_confirm": "Strong-password-723!",
                "role": "admin",
            },
            format="json",
        )
        self.assertEqual(registration.status_code, 201)
        student = User.objects.get(email="student@example.com")
        self.assertEqual(student.role, User.Role.STUDENT)
        self.assertTrue(student.check_password("Strong-password-723!"))
        self.assertNotIn("password", registration.data)

        login = self.client.post(
            reverse("login"),
            {"email": "STUDENT@EXAMPLE.COM", "password": "Strong-password-723!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.assertIn("access", login.data)
        self.assertEqual(login.data["user"]["role"], "student")
        self.assertNotIn("password", login.data["user"])

    def test_profile_update_does_not_allow_role_or_email_changes(self):
        student = User.objects.create_user(
            email="profile@example.com",
            password="Strong-password-723!",
            full_name="Before",
        )
        self.client.force_authenticate(student)
        response = self.client.patch(
            reverse("profile"),
            {"full_name": "After", "email": "attacker@example.com", "role": "admin"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        student.refresh_from_db()
        self.assertEqual(student.full_name, "After")
        self.assertEqual(student.email, "profile@example.com")
        self.assertEqual(student.role, User.Role.STUDENT)

    def test_admin_user_management_is_role_restricted(self):
        student = User.objects.create_user(email="member@example.com", password="Strong-password-723!")
        self.client.force_authenticate(student)
        response = self.client.get("/api/v1/admin/users/")
        self.assertEqual(response.status_code, 403)

        admin = User.objects.create_superuser(email="admin@example.com", password="Strong-password-723!")
        self.client.force_authenticate(admin)
        response = self.client.get("/api/v1/admin/users/")
        self.assertEqual(response.status_code, 200)

    def test_admin_email_login_and_jwt_refresh_rotation(self):
        admin = User.objects.create_superuser(
            email="admin-login@example.com", password="Strong-password-723!"
        )
        login = self.client.post(
            reverse("login"),
            {"email": admin.email, "password": "Strong-password-723!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.assertEqual(login.data["user"]["role"], "admin")
        refreshed = self.client.post(
            reverse("token-refresh"),
            {"refresh": login.data["refresh"]},
            format="json",
        )
        self.assertEqual(refreshed.status_code, 200)
        self.assertIn("access", refreshed.data)
        self.assertIn("refresh", refreshed.data)
        old_token = self.client.post(
            reverse("token-refresh"),
            {"refresh": login.data["refresh"]},
            format="json",
        )
        self.assertEqual(old_token.status_code, 401)

    def test_logout_blacklists_refresh_token(self):
        user = User.objects.create_user(email="logout@example.com", password="Strong-password-723!")
        login = self.client.post(
            reverse("login"),
            {"email": user.email, "password": "Strong-password-723!"},
            format="json",
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        response = self.client.post(
            reverse("logout"),
            {"refresh": login.data["refresh"]},
            format="json",
        )
        self.assertEqual(response.status_code, 204)

    def test_protected_profile_rejects_missing_or_invalid_jwt(self):
        self.assertEqual(self.client.get(reverse("profile")).status_code, 401)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer invalid")
        self.assertEqual(self.client.get(reverse("profile")).status_code, 401)
