"""Shared, framework-level helpers.

Deliberately separate from `app/services/` (business logic with a database
session) and `app/routers/` (HTTP surface). OAuth client construction lives here
so no router imports another router.
"""
