"""Google OpenID Connect client for the Starlette/FastAPI integration.

Why this is a module and not a block in a route
-----------------------------------------------
The Google client is stateless configuration, not request handling. Keeping it
here lets the auth router stay about sessions and the database, and lets tests
patch one object rather than a route-local global.

Why it reads `settings` instead of `os.environ[...]`
----------------------------------------------------
`app.main` imports every router at module scope. Reading a missing environment
variable with `os.environ["GOOGLE_CLIENT_ID"]` at import time would make the
whole application — including `/health`, Alembic and every unrelated test —
fail to start when Google login simply hasn't been configured yet. The
placeholder defaults in `Settings` are safe to register; the routes check
`settings.google_oauth_configured` before starting a flow and send the browser
back to `/login?error=google` instead of starting an unusable flow.

OpenID Connect discovery means Authlib validates the ID token's signature,
`aud`, `iss` and expiry against Google's published keys. We never store Google's
access or refresh token: the only durable fact is the verified `sub` claim.
"""

from authlib.integrations.starlette_client import OAuth

from app.config import settings

GOOGLE_SERVER_METADATA_URL = "https://accounts.google.com/.well-known/openid-configuration"
GOOGLE_SCOPES = "openid email profile"

oauth = OAuth()
oauth.register(
    name="google",
    client_id=settings.GOOGLE_CLIENT_ID,
    client_secret=settings.GOOGLE_CLIENT_SECRET,
    server_metadata_url=GOOGLE_SERVER_METADATA_URL,
    client_kwargs={"scope": GOOGLE_SCOPES},
)
