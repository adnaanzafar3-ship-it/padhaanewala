"""Google OpenID Connect flow, exercised through the real app and database.

Authlib's network calls are stubbed at the client boundary; everything after
the verified claims — account resolution, linking rules, the refresh ledger,
cookie attributes, redirects and logout — runs exactly as in production.
"""

import uuid

import pytest
from authlib.integrations.starlette_client import OAuthError
from fastapi import Response
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.config import settings
from app.core.google_oauth import oauth
from app.database import SessionLocal
from app.main import app
from app.models import Role, StudentProfile, User
from app.utils.security import hash_password

LOGIN_URL = "https://www.padhaanewala.com/api/v1/auth/google/login"
CALLBACK_URL = "https://www.padhaanewala.com/api/v1/auth/google/callback"
GOOGLE_AUTH_URL = (
    "https://accounts.google.com/o/oauth2/v2/auth?client_id=test&state=test"
)


@pytest.fixture
def client():
    with TestClient(app, follow_redirects=False) as test_client:
        yield test_client


@pytest.fixture
def google_config(monkeypatch):
    monkeypatch.setattr(settings, "FRONTEND_URL", "https://www.padhaanewala.com")
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_ID", "a-google-client-id")
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_SECRET", "a-google-secret")
    monkeypatch.setattr(settings, "OAUTH_STATE_SECRET", "an-oauth-state-secret")
    monkeypatch.setattr(settings, "GOOGLE_REDIRECT_URI", CALLBACK_URL)


def _unique_email(prefix: str = "google") -> str:
    return f"{prefix}.{uuid.uuid4().hex[:10]}@example.com"


def _claims(
    *,
    email: str,
    sub: str | None = None,
    verified: bool = True,
    name: str = "Google Student",
    picture: str = "https://lh3.googleusercontent.com/a/test-avatar",
) -> dict:
    return {
        "sub": sub or f"google-sub-{uuid.uuid4().hex}",
        "email": email,
        "email_verified": verified,
        "name": name,
        "picture": picture,
    }


def _stub_redirect(monkeypatch, captured: dict):
    async def fake_authorize_redirect(request, redirect_uri=None, **kwargs):
        captured["redirect_uri"] = redirect_uri
        captured["session_next"] = request.session.get("oauth_next")
        return Response(
            status_code=302, headers={"Location": GOOGLE_AUTH_URL}, media_type=None
        )

    monkeypatch.setattr(oauth.google, "authorize_redirect", fake_authorize_redirect)


def _stub_token(monkeypatch, claims: dict | None = None, error: bool = False):
    async def fake_authorize_access_token(request):
        if error:
            raise OAuthError(error="access_denied", description="user said no")
        return {"access_token": "not-stored", "userinfo": claims}

    monkeypatch.setattr(
        oauth.google, "authorize_access_token", fake_authorize_access_token
    )


def _cookie_headers(response) -> list[str]:
    return response.headers.get_list("set-cookie")


def _has_cookie(response, name: str) -> bool:
    return any(f"{name}=" in header for header in _cookie_headers(response))


def _make_password_user(email: str) -> int:
    with SessionLocal() as db:
        role = db.scalar(select(Role).where(Role.name == "student"))
        assert role is not None
        user = User(
            email=email,
            mobile=f"9{uuid.uuid4().int % 1_000_000_000:09d}",
            password_hash=hash_password("password123"),
            is_active=True,
            is_email_verified=False,
            is_mobile_verified=False,
        )
        db.add(user)
        db.flush()
        user.roles.append(role)
        db.add(StudentProfile(user_id=user.id, name="Password Student"))
        db.commit()
        return user.id


def _get_user(user_id: int):
    with SessionLocal() as db:
        user = db.get(User, user_id)
        assert user is not None
        return {
            "email": user.email,
            "mobile": user.mobile,
            "password_hash": user.password_hash,
            "google_sub": user.google_sub,
            "profile_picture": user.profile_picture,
            "is_email_verified": user.is_email_verified,
            "roles": [role.name for role in user.roles],
            "age_band": user.age_band,
        }


# 1/8 — the browser is sent to Google, not fetched by the SPA.
def test_login_endpoint_redirects_to_google(client, google_config, monkeypatch):
    captured: dict = {}
    _stub_redirect(monkeypatch, captured)

    response = client.get("/api/v1/auth/google/login?next=/scholarships")

    assert response.status_code == 302
    assert response.headers["location"] == GOOGLE_AUTH_URL
    assert captured["redirect_uri"] == CALLBACK_URL
    assert captured["session_next"] == "/scholarships"
    state_cookie = next(
        header for header in _cookie_headers(response) if "pdw_oauth_state=" in header
    )
    lowered = state_cookie.lower()
    assert "httponly" in lowered
    assert "samesite=lax" in lowered
    assert "secure" not in lowered  # development, not production


# 2/8 — a rejected or mismatched OAuth response never reaches account code.
def test_callback_rejects_oauth_error(client, google_config, monkeypatch):
    _stub_token(monkeypatch, error=True)

    response = client.get("/api/v1/auth/google/callback?code=bad&state=bad")

    assert response.status_code == 303
    assert response.headers["location"] == (
        "https://www.padhaanewala.com/login?error=google"
    )
    assert not _has_cookie(response, settings.REFRESH_COOKIE_NAME)


# 3/8 — an existing password user is linked by verified email, not duplicated.
def test_existing_user_is_linked_by_verified_email(client, google_config, monkeypatch):
    email = _unique_email("link")
    user_id = _make_password_user(email)
    before = _get_user(user_id)
    claims = _claims(email=email.upper(), sub="sub-link-existing-user")
    _stub_token(monkeypatch, claims)

    response = client.get("/api/v1/auth/google/callback?code=ok&state=ok")

    assert response.status_code == 303
    assert _has_cookie(response, settings.REFRESH_COOKIE_NAME)
    after = _get_user(user_id)
    assert after["google_sub"] == "sub-link-existing-user"
    assert after["is_email_verified"] is True
    # Linking must not destroy the existing local credential.
    assert after["password_hash"] == before["password_hash"]
    assert after["mobile"] == before["mobile"]


# 4/8 — a brand-new Google user is created with no phone and no password.
def test_new_google_user_is_created(client, google_config, monkeypatch):
    email = _unique_email("new")
    claims = _claims(email=email, sub="sub-new-google-user", name="Ada Google")
    _stub_token(monkeypatch, claims)

    response = client.get("/api/v1/auth/google/callback?code=ok&state=ok")

    assert response.status_code == 303
    assert _has_cookie(response, settings.REFRESH_COOKIE_NAME)
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == email))
        assert user is not None
        assert user.google_sub == "sub-new-google-user"
        assert user.mobile is None
        assert user.password_hash is None
        assert user.is_email_verified is True
        assert user.is_mobile_verified is False
        assert user.profile_picture == claims["picture"]
        assert user.age_band is None  # the global AgeGate will ask
        assert [r.name for r in user.roles] == ["student"]
        profile = db.scalar(
            select(StudentProfile).where(StudentProfile.user_id == user.id)
        )
        assert profile is not None and profile.name == "Ada Google"


# Unverified email must not create or claim an account.
def test_unverified_email_does_not_create_account(client, google_config, monkeypatch):
    email = _unique_email("unverified")
    _stub_token(monkeypatch, _claims(email=email, verified=False))

    response = client.get("/api/v1/auth/google/callback?code=ok&state=ok")

    assert response.status_code == 303
    assert response.headers["location"].endswith("/login?error=google")
    assert not _has_cookie(response, settings.REFRESH_COOKIE_NAME)
    with SessionLocal() as db:
        assert db.scalar(select(User).where(User.email == email)) is None


# 5/8 + 7/8 — the issued cookie is usable, and a validated `next` is honoured.
def test_session_cookie_works_and_safe_next_redirects(client, google_config, monkeypatch):
    captured: dict = {}
    _stub_redirect(monkeypatch, captured)
    email = _unique_email("next")
    _stub_token(monkeypatch, _claims(email=email))

    login = client.get("/api/v1/auth/google/login?next=/scholarships")
    assert login.status_code == 302
    callback = client.get("/api/v1/auth/google/callback?code=ok&state=ok")

    assert callback.status_code == 303
    assert callback.headers["location"] == "https://www.padhaanewala.com/scholarships"
    refresh_cookie = next(
        header
        for header in _cookie_headers(callback)
        if f"{settings.REFRESH_COOKIE_NAME}=" in header
    )
    lowered = refresh_cookie.lower()
    assert "httponly" in lowered
    assert "samesite=strict" in lowered
    assert "domain=" not in lowered
    assert "secure" not in lowered  # development

    refreshed = client.post(
        "/api/v1/auth/refresh",
        json={},
        headers={"Origin": "http://localhost:3000"},
    )
    assert refreshed.status_code == 200, refreshed.text
    assert refreshed.json()["access_token"]


def test_unsafe_next_falls_back_to_dashboard(client, google_config, monkeypatch):
    captured: dict = {}
    _stub_redirect(monkeypatch, captured)
    _stub_token(monkeypatch, _claims(email=_unique_email("unsafe")))

    client.get("/api/v1/auth/google/login?next=//evil.example")
    callback = client.get("/api/v1/auth/google/callback?code=ok&state=ok")

    assert callback.headers["location"] == "https://www.padhaanewala.com/dashboard"


# 8/8 — logout still revokes the Google-issued refresh family.
def test_logout_revokes_google_session(client, google_config, monkeypatch):
    _stub_token(monkeypatch, _claims(email=_unique_email("logout")))
    callback = client.get("/api/v1/auth/google/callback?code=ok&state=ok")
    assert callback.status_code == 303

    logout = client.post(
        "/api/v1/auth/logout",
        json={},
        headers={"Origin": "http://localhost:3000"},
    )
    assert logout.status_code == 200, logout.text
    assert logout.json()["data"]["revoked_tokens"] >= 1

    refreshed = client.post(
        "/api/v1/auth/refresh",
        json={},
        headers={"Origin": "http://localhost:3000"},
    )
    assert refreshed.status_code == 401


# Existing email/password login must remain untouched by nullable columns.
def test_password_login_still_works(client, google_config, monkeypatch):
    email = _unique_email("password")
    _make_password_user(email)

    response = client.post(
        "/api/v1/auth/login", json={"email": email, "password": "password123"}
    )

    assert response.status_code == 200, response.text
    assert _has_cookie(response, settings.REFRESH_COOKIE_NAME)


def test_google_only_user_password_login_returns_401_not_500(client, google_config, monkeypatch):
    email = _unique_email("nopassword")
    _stub_token(monkeypatch, _claims(email=email))

    assert client.get("/api/v1/auth/google/callback?code=ok&state=ok").status_code == 303
    response = client.post(
        "/api/v1/auth/login", json={"email": email, "password": "anything123"}
    )

    assert response.status_code == 401
