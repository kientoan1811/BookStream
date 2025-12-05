"""Staff management service."""
from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..core.security import get_password_hash
from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.staff import StaffCreateRequest, StaffResponse, StaffUpdateRequest


@dataclass
class StaffQueryParams:
    search: Optional[str] = None
    role_filter: Optional[str] = "all"  # all, admin, manager, staff
    sort_by: Optional[str] = "none"  # none, staffId, fullName, role, salary
    sort_dir: Optional[str] = "asc"


def query_staff(db: Session, params: StaffQueryParams) -> List[dict]:
    """Query staff with filtering, searching, and sorting."""
    where_clauses = ["1=1"]
    query_params = {}
    
    if params.search:
        where_clauses.append("(LOWER(full_name) LIKE LOWER(:search) OR LOWER(username) LIKE LOWER(:search) OR LOWER(email) LIKE LOWER(:search) OR LOWER(staff_id) LIKE LOWER(:search))")
        query_params["search"] = f"%{params.search}%"
    
    if params.role_filter and params.role_filter != "all":
        where_clauses.append("LOWER(role) = LOWER(:role)")
        query_params["role"] = params.role_filter
    
    sort_column = {
        'staffId': 'staff_id',
        'fullName': 'full_name',
        'role': 'role',
        'salary': 'salary',
    }.get(params.sort_by, 'staff_id')
    
    sort_direction = 'DESC' if params.sort_dir == 'desc' else 'ASC'
    
    sql = f"""
        SELECT staff_id, username, email, full_name, role, salary
        FROM staff
        WHERE {' AND '.join(where_clauses)}
        ORDER BY {sort_column} {sort_direction}
    """
    
    rows = fetch_all(db, sql, query_params)
    return [
        {
            "staffId": row["staff_id"],
            "username": row["username"],
            "email": row["email"],
            "fullName": row["full_name"],
            "role": row["role"],
            "salary": float(row["salary"] or 0),
        }
        for row in rows
    ]


def list_staff(db: Session) -> List[StaffResponse]:
    rows = fetch_all(db, "SELECT staff_id, username, email, full_name, role, salary FROM staff ORDER BY staff_id DESC")
    return [
        StaffResponse(
            staff_id=row["staff_id"],
            username=row["username"],
            email=row["email"],
            full_name=row["full_name"],
            role=row["role"],
            salary=float(row["salary"] or 0),
        )
        for row in rows
    ]


def create_staff(db: Session, payload: StaffCreateRequest) -> StaffResponse:
    existing = fetch_one(
        db,
        "SELECT staff_id FROM staff WHERE username = :username OR email = :email OR staff_id = :staff_id",
        {"username": payload.username, "email": payload.email, "staff_id": payload.staff_id},
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Staff already exists")
    result = execute(
        db,
        """
        INSERT INTO staff (staff_id, full_name, username, email, password_hash, role, salary)
        VALUES (:staff_id, :full_name, :username, :email, :password_hash, :role, :salary)
        """,
        {
            "staff_id": payload.staff_id,
            "full_name": payload.full_name,
            "username": payload.username,
            "email": payload.email,
            "password_hash": get_password_hash(payload.password),
            "role": payload.role,
            "salary": payload.salary,
        },
    )
    db.commit()
    return StaffResponse(
        staff_id=payload.staff_id,
        username=payload.username,
        email=payload.email,
        full_name=payload.full_name,
        role=payload.role,
        salary=payload.salary,
    )


def update_staff(db: Session, staff_id: str, payload: StaffUpdateRequest) -> StaffResponse:
    staff = fetch_one(
        db, "SELECT staff_id, username, email, full_name, role, salary FROM staff WHERE staff_id = :staff_id", {"staff_id": staff_id}
    )
    if not staff:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff not found")
    execute(
        db,
        """
        UPDATE staff
        SET email = COALESCE(:email, email),
            full_name = COALESCE(:full_name, full_name),
            role = COALESCE(:role, role),
            salary = COALESCE(:salary, salary),
            password_hash = COALESCE(:password_hash, password_hash)
        WHERE staff_id = :staff_id
        """,
        {
            "email": payload.email,
            "full_name": payload.full_name,
            "role": payload.role,
            "salary": payload.salary,
            "password_hash": get_password_hash(payload.password) if payload.password else None,
            "staff_id": staff_id,
        },
    )
    db.commit()
    updated = fetch_one(
        db, "SELECT staff_id, username, email, full_name, role, salary FROM staff WHERE staff_id = :staff_id", {"staff_id": staff_id}
    )
    return StaffResponse(
        staff_id=updated["staff_id"],
        username=updated["username"],
        email=updated["email"],
        full_name=updated["full_name"],
        role=updated["role"],
        salary=float(updated["salary"] or 0),
    )


def delete_staff(db: Session, staff_id: str, force: bool = False) -> None:
    """
    Delete a staff member.
    
    If force=False and staff has related records (orders or supervisions), raise an error with info.
    If force=True, delete anyway (CASCADE will remove supervisions, SET NULL on orders).
    """
    exists = fetch_one(db, "SELECT staff_id FROM staff WHERE staff_id = :staff_id", {"staff_id": staff_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff not found")
    
    # Check for related orders
    order_check = fetch_all(
        db,
        """
        SELECT order_id 
        FROM customer_order 
        WHERE staff_id = :staff_id
        ORDER BY order_id
        LIMIT 10
        """,
        {"staff_id": staff_id}
    )
    
    # Check for supervision relationships (as supervisor or supervisee)
    supervision_check = fetch_all(
        db,
        """
        SELECT supervisor_id, supervisee_id 
        FROM staff_supervision 
        WHERE supervisor_id = :staff_id OR supervisee_id = :staff_id
        LIMIT 10
        """,
        {"staff_id": staff_id}
    )
    
    if (order_check or supervision_check) and not force:
        details = []
        if order_check:
            order_ids = [str(row["order_id"]) for row in order_check]
            order_list = ", ".join(order_ids)
            if len(order_check) >= 10:
                order_list += "..."
            details.append(f"orders #{order_list}")
        if supervision_check:
            sup_count = len(supervision_check)
            details.append(f"{sup_count} supervision relationship(s)")
        
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Staff is related to: {'; '.join(details)}"
        )
    
    execute(db, "DELETE FROM staff WHERE staff_id = :staff_id", {"staff_id": staff_id})
    db.commit()
