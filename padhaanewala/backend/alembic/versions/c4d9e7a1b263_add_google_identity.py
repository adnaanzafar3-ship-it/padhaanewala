"""Link Google identities to users without breaking password accounts.

    Revision ID: c4d9e7a1b263
    Revises: b2f8c4d9e731
    Create Date: 2026-12-01 00:00:00.000000

A Google OpenID Connect account supplies a stable `sub`, a verified email, a
display name and an avatar — but no Indian mobile number and no local password.
`users.mobile` and `users.password_hash` were both NOT NULL, so a Google-only
signup could not be inserted at all.

Two nullable facts model this honestly:

* `google_sub` — present when the account has been linked to Google.
* `password_hash` — present when the account has a local password.

A linked account can hold *both*: an existing email/password user who signs in
with a verified Google email keeps their password and gains a `google_sub`. A
single `auth_provider` string would have been lossy for that case, which is why
it is deliberately absent.

`google_sub` is UNIQUE but nullable. PostgreSQL treats each NULL as distinct,
so every pre-existing password user satisfies the constraint without needing a
placeholder value written into the column.
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "c4d9e7a1b263"
down_revision: str | Sequence[str] | None = "b2f8c4d9e731"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("google_sub", sa.String(length=255), nullable=True))
    op.add_column(
        "users", sa.Column("profile_picture", sa.String(length=2048), nullable=True)
    )
    # A plain UNIQUE index is sufficient: PostgreSQL allows multiple NULLs in a
    # unique index, so unlinked accounts do not collide.
    op.create_index(
        "ix_users_google_sub", "users", ["google_sub"], unique=True
    )
    op.alter_column(
        "users", "mobile", existing_type=sa.String(length=20), nullable=True
    )
    op.alter_column(
        "users", "password_hash", existing_type=sa.String(length=255), nullable=True
    )


def downgrade() -> None:
    op.alter_column(
        "users", "mobile", existing_type=sa.String(length=20), nullable=False
    )
    op.alter_column(
        "users", "password_hash", existing_type=sa.String(length=255), nullable=False
    )
    op.drop_index("ix_users_google_sub", table_name="users")
    op.drop_column("users", "profile_picture")
    op.drop_column("users", "google_sub")
