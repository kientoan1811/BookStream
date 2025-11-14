from __future__ import annotations

from fastapi import APIRouter

from .routes import admin, auth, cart, catalog, profile

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(catalog.router)
api_router.include_router(cart.router)
api_router.include_router(profile.router)
api_router.include_router(admin.router)
