"""Cookie/response half of the existing session system.

`session_service` owns the refresh-token ledger; this module owns the HTTP
response that carries its token. It exists because three routers now need the
same cookie attributes — password login, refresh/logout, and Google callback —
and importing one router from another would create a cycle.

There is deliberately no second session mechanism here: every sign-in path
mints the same refresh-ledger family and sets the same HttpOnly cookie.
"""

from fastapi import Response
from sqlalchemy.orm import Session

from app.config import settings
from app.roles import RoleName
from app.schemas.common import TokenResponse
from app.services import session_service


def set_refresh_cookie(response: Response, token: str) -> None:
    """Issue the session's refresh token as an HttpOnly cookie.

    The 30-day credential never appears in a response body, so no script in the
    origin — including an XSS payload — can read it. `Secure` is derived from
    APP_ENV rather than a separate flag so a production deployment cannot
    report development and silently ship a cookie that travels in cleartext.

    No `Domain` is set. The callback is registered on the site origin and the
    frontend calls the API through a same-origin `/api/v1` rewrite, so a
    host-only cookie is sufficient and cannot leak to sibling subdomains.
    """
    response.set_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        value=token,
        max_age=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        httponly=True,
        secure=settings.APP_ENV == "production",
        samesite="strict",
        path=settings.REFRESH_COOKIE_PATH,
    )


def clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=settings.REFRESH_COOKIE_NAME, path=settings.REFRESH_COOKIE_PATH
    )


def issue_session(
    db: Session,
    user,
    request,
    response: Response,
    family: str | None = None,
) -> TokenResponse:
    """Mint a refresh-ledger row, set its cookie, return the body token.

    The access token is the only credential in the response body; the refresh
    token travels as an HttpOnly cookie. The caller commits.
    """
    role_names = ",".join(role.name for role in user.roles) or RoleName.STUDENT.value
    tokens = session_service.issue(db, user, role_names, request=request, family=family)
    set_refresh_cookie(response, tokens["refresh"].token)
    return TokenResponse(
        access_token=tokens["access"], refresh_token=None, token_type="bearer"
    )
