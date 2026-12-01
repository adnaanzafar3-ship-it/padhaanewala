"""Google OpenID Connect sign-in, built on the existing session system.

Route shape (registered on the site origin via the Next.js `/api/v1` rewrite):

    GET /api/v1/auth/google/login?next=/some/local/path
    GET /api/v1/auth/google/callback?code=...&state=...

The callback is deliberately *not* on `api.padhaanewala.com`: the refresh cookie
is host-only, and a cookie set on the API host would never be sent by the site
(`credentials: "same-origin"`). Authlib validates the OAuth `state` and the OIDC
ID token; this module only decides which local user the verified identity maps
to and then calls the same `auth_session.issue_session` used by password login.

No Google access/refresh token is stored. The durable facts are `google_sub`,
the verified email, and the display name/avatar needed by the UI.
"""

import logging
from datetime import UTC, datetime

from authlib.integrations.starlette_client import OAuthError
from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import RedirectResponse
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import settings
from app.core.google_oauth import oauth
from app.database import get_db
from app.models import Role, StudentProfile, User
from app.roles import RoleName
from app.services import auth_session
from app.utils import audit

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

logger = logging.getLogger(__name__)

_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo"
_DEFAULT_NEXT = "/dashboard"


def _frontend_url(path: str) -> str:
    return f"{settings.FRONTEND_URL.rstrip('/')}/{path.lstrip('/')}"


def _safe_next(value: str | None) -> str:
    """Only accept a local absolute path, never a URL or protocol-relative path.

    `//evil.example` and `/\\evil.example` are the two classic bypasses: a
    browser normalises the backslash form into the slash form before navigating.
    Both are rejected here rather than at redirect time, so the value carried in
    the short-lived session is already safe.
    """
    if not value or not value.startswith("/") or value.startswith("//"):
        return _DEFAULT_NEXT
    if "\\" in value or any(ch in value for ch in ("\r", "\n")):
        return _DEFAULT_NEXT
    return value


def _error_redirect(code: str = "google") -> RedirectResponse:
    """Send a failed browser flow back to a human-readable login error."""
    return RedirectResponse(_frontend_url(f"/login?error={code}"), status_code=303)


def _unconfigured() -> bool:
    if settings.google_oauth_configured:
        return False
    logger.warning("Google login attempted without GOOGLE_* credentials configured")
    return True


@router.get("/google/login")
async def google_login(request: Request, next: str | None = Query(default=None)):
    """Start the browser flow. `state`/`nonce` live in the session cookie."""
    if _unconfigured():
        return _error_redirect()
    request.session["oauth_next"] = _safe_next(next)
    return await oauth.google.authorize_redirect(
        request, settings.GOOGLE_REDIRECT_URI
    )


async def _google_claims(token: dict) -> dict | None:
    """Return validated claims from the ID token, or the userinfo fallback.

    Authlib's `authorize_access_token` verifies the ID token signature, issuer,
    audience and expiry and stores the result in `token["userinfo"]`. The
    fallback exists only for providers that return an opaque access token with
    no ID token despite the `openid` scope; it is still a server-side HTTPS call
    with the validated token, never a trust of browser-supplied profile fields.
    """
    claims = token.get("userinfo")
    if isinstance(claims, dict) and claims.get("sub"):
        return claims
    try:
        response = await oauth.google.get(_USERINFO_URL, token=token)
        claims = response.json()
    except Exception:
        logger.exception("Google userinfo request failed")
        return None
    return claims if isinstance(claims, dict) else None


def _find_by_email(db: Session, email: str) -> User | None:
    """Case-insensitive lookup; PostgreSQL's `=` is case-sensitive."""
    return db.scalar(select(User).where(func.lower(User.email) == email.lower()))


@router.get("/google/callback")
async def google_callback(
    request: Request,
    db: Session = Depends(get_db),
):
    if _unconfigured():
        return _error_redirect()

    try:
        token = await oauth.google.authorize_access_token(request)
    except OAuthError:
        # Authlib has already validated `state`; a mismatch or a provider error
        # is logged here but never reflected to the browser beyond a generic code.
        logger.warning("Google OAuth exchange failed", exc_info=True)
        return _error_redirect()

    claims = await _google_claims(token)
    if claims is None:
        return _error_redirect()

    sub = claims.get("sub")
    raw_email = claims.get("email")
    if not sub or not raw_email:
        logger.warning("Google identity lacked sub or email claims")
        return _error_redirect()
    email = str(raw_email).strip().lower()
    email_verified = claims.get("email_verified") is True
    next_path = _safe_next(request.session.pop("oauth_next", None))
    request.session.clear()

    # `sub` wins: an email can be changed or reused at Google, the subject cannot.
    user = db.scalar(select(User).where(User.google_sub == sub))
    if user is None and email_verified:
        user = _find_by_email(db, email)
        if user is not None:
            if user.google_sub and user.google_sub != sub:
                # Two different Google subjects claiming one address. Linking the
                # second one would hand over the first account, so fail closed.
                logger.warning("refusing Google link: email already bound to another sub")
                return _error_redirect()
            user.google_sub = sub
    elif user is None:
        # No existing link and an unverified address: creating an account here
        # would let anybody claim someone else's email by guessing it.
        logger.warning("refusing Google signup with unverified email")
        return _error_redirect()

    if user is None:
        name = str(claims.get("name") or email.split("@")[0])[:255]
        user = User(
            email=email,
            mobile=None,
            password_hash=None,
            google_sub=sub,
            profile_picture=claims.get("picture"),
            is_active=True,
            is_email_verified=True,
            is_mobile_verified=False,
        )
        db.add(user)
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            # A concurrent request may have created the same identity between
            # the lookup above and the insert. Re-read rather than fail the user.
            user = db.scalar(select(User).where(User.google_sub == sub))
            if user is None:
                return _error_redirect()

    if not user.is_active:
        db.rollback()
        return _error_redirect()

    user.is_email_verified = True
    user.last_login_at = datetime.now(UTC)
    if not user.profile_picture and claims.get("picture"):
        user.profile_picture = claims["picture"]

    role = db.scalar(select(Role).where(Role.name == RoleName.STUDENT.value))
    if role is None:
        db.rollback()
        logger.error("Google login refused: student role is not provisioned")
        return _error_redirect()
    if not any(r.name == RoleName.STUDENT.value for r in user.roles):
        user.roles.append(role)

    if db.scalar(
        select(StudentProfile).where(StudentProfile.user_id == user.id)
    ) is None:
        db.add(
            StudentProfile(
                user_id=user.id,
                name=str(claims.get("name") or email.split("@")[0])[:255],
            )
        )

    audit.record(
        db,
        request=request,
        action="login",
        entity_type="user",
        entity_id=user.id,
        actor=user,
        new_value={"method": "google"},
    )

    response = RedirectResponse(_frontend_url(next_path), status_code=303)
    auth_session.issue_session(db, user, request, response)
    db.commit()
    return response
