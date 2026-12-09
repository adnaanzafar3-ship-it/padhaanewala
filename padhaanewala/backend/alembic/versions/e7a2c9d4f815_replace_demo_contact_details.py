"""Replace the seeded demo contact identity with the real one.

Revision ID: e7a2c9d4f815
Revises: c4d9e7a1b263
Create Date: 2026-12-09 00:00:00.000000

`e6b2f4a90c31` seeded `site_settings` with `hello@padhaanewala.in` and
`+91 98765 43210`, and `f4a1c6d8e902` moved only the address to `.com`. Those
were placeholders. The address the public site publishes (``frontend/lib/site.ts``)
is now ``padhaanewalaquery@gmail.com`` / ``+91 97391 53349``, so the admin
console must show the same pair instead of a second, drifting opinion.

Only untouched seed values are migrated: a value an admin has since edited is a
deliberate choice and is left alone. The server defaults change too, so a fresh
database cannot reintroduce the placeholders through raw SQL, and the ORM
defaults in ``app/models/site_setting.py`` change alongside them.
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e7a2c9d4f815"
down_revision: str | Sequence[str] | None = "c4d9e7a1b263"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_OLD_EMAILS = ("hello@padhaanewala.com", "hello@padhaanewala.in")
_NEW_EMAIL = "padhaanewalaquery@gmail.com"
_OLD_PHONE = "+91 98765 43210"
_NEW_PHONE = "+91 97391 53349"


def upgrade() -> None:
    op.execute(
        sa.text(
            "UPDATE site_settings SET support_email = :new, updated_at = now() "
            "WHERE id = 1 AND support_email IN (:old_com, :old_in)"
        ).bindparams(new=_NEW_EMAIL, old_com=_OLD_EMAILS[0], old_in=_OLD_EMAILS[1])
    )
    op.execute(
        sa.text(
            "UPDATE site_settings SET contact_phone = :new, updated_at = now() "
            "WHERE id = 1 AND contact_phone = :old"
        ).bindparams(new=_NEW_PHONE, old=_OLD_PHONE)
    )
    op.alter_column(
        "site_settings",
        "support_email",
        existing_type=sa.String(length=254),
        server_default=_NEW_EMAIL,
        existing_nullable=False,
    )
    op.alter_column(
        "site_settings",
        "contact_phone",
        existing_type=sa.String(length=30),
        server_default=_NEW_PHONE,
        existing_nullable=False,
    )


def downgrade() -> None:
    op.alter_column(
        "site_settings",
        "support_email",
        existing_type=sa.String(length=254),
        server_default=_OLD_EMAILS[0],
        existing_nullable=False,
    )
    op.alter_column(
        "site_settings",
        "contact_phone",
        existing_type=sa.String(length=30),
        server_default=_OLD_PHONE,
        existing_nullable=False,
    )
    op.execute(
        sa.text(
            "UPDATE site_settings SET support_email = :old, updated_at = now() "
            "WHERE id = 1 AND support_email = :new"
        ).bindparams(old=_OLD_EMAILS[0], new=_NEW_EMAIL)
    )
    op.execute(
        sa.text(
            "UPDATE site_settings SET contact_phone = :old, updated_at = now() "
            "WHERE id = 1 AND contact_phone = :new"
        ).bindparams(old=_OLD_PHONE, new=_NEW_PHONE)
    )
