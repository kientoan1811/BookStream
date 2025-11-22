from __future__ import annotations

from fastapi import APIRouter

from . import admin_controller, auth_controller, cart_controller, catalog_controller, profile_controller

api_router = APIRouter()
api_router.include_router(auth_controller.router)
api_router.include_router(catalog_controller.router)
api_router.include_router(cart_controller.router)
api_router.include_router(profile_controller.router)
api_router.include_router(admin_controller.router)
