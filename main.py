
import re
import sqlite3
from pathlib import Path
from datetime import datetime, timezone
from typing import Literal
from contextlib import contextmanager
from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel, Field, field_validator


# --------------------------------------------------
# 1. APPLICATION CONFIGURATION
# --------------------------------------------------

app = FastAPI(
    title="Hyperion LeadFlow API",
    description="Business lead management backend",
    version="1.0.0"
)

DB_PATH = Path(__file__).with_name("leadflow.db")


# --------------------------------------------------
# 2. DATABASE INITIALIZATION
# --------------------------------------------------

@contextmanager
def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row

    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def initialize_database():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS leads (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                phone TEXT,
                company TEXT,
                message TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'new',
                created_at TEXT NOT NULL
            )
        """)


initialize_database()


# --------------------------------------------------
# 3. INPUT VALIDATION
# --------------------------------------------------

class LeadCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=150)
    phone: str | None = Field(default=None, max_length=20)
    company: str | None = Field(default=None, max_length=150)
    message: str = Field(min_length=10, max_length=2000)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Name must contain at least 2 characters")

        return value

    @field_validator("email")
    @classmethod
    def validate_email(cls, value):
        value = value.strip().lower()

        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", value):
            raise ValueError("Invalid email address")

        return value

    @field_validator("message")
    @classmethod
    def validate_message(cls, value):
        value = value.strip()

        if len(value) < 10:
            raise ValueError("Message is too short")

        return value


class LeadStatusUpdate(BaseModel):
    status: Literal[
        "new",
        "contacted",
        "qualified",
        "converted",
        "rejected"
    ]


# --------------------------------------------------
# 4. HEALTH CHECK
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "company": "HYPERION TECHNOLOGIES",
        "product": "LeadFlow",
        "status": "running"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


# --------------------------------------------------
# 5. CREATE A LEAD
# --------------------------------------------------

@app.post("/api/leads", status_code=201)
def create_lead(lead: LeadCreate):

    created_at = datetime.now(timezone.utc).isoformat()

    with get_connection() as connection:

        cursor = connection.execute("""
            INSERT INTO leads (
                name,
                email,
                phone,
                company,
                message,
                status,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            lead.name,
            lead.email,
            lead.phone,
            lead.company,
            lead.message,
            "new",
            created_at
        ))

        lead_id = cursor.lastrowid

        row = connection.execute(
            "SELECT * FROM leads WHERE id = ?",
            (lead_id,)
        ).fetchone()

        return dict(row)


# --------------------------------------------------
# 6. GET ALL LEADS
# --------------------------------------------------

@app.get("/api/leads")
def get_leads(
    limit: int = Query(default=50, ge=1, le=100)
):

    with get_connection() as connection:

        rows = connection.execute("""
            SELECT * FROM leads
            ORDER BY id DESC
            LIMIT ?
        """, (limit,)).fetchall()

        return {
            "total": len(rows),
            "leads": [dict(row) for row in rows]
        }
@app.get("/api/leads/stats")
def get_lead_stats():

    with get_connection() as connection:

        row = connection.execute("""
            SELECT
                COUNT(*) AS total_leads,
                COUNT(CASE WHEN status = 'new' THEN 1 END) AS new_leads,
                COUNT(CASE WHEN status = 'rejected' THEN 1 END) AS rejected_leads,
                COUNT(CASE WHEN status = 'qualified' THEN 1 END) AS qualified_leads,
                COUNT(CASE WHEN status = 'contacted' THEN 1 END) AS contacted_leads,
                COUNT(CASE WHEN status = 'converted' THEN 1 END) AS converted_leads
            FROM leads
        """).fetchone()

        return dict(row)

# --------------------------------------------------
# 7. GET ONE LEAD
# --------------------------------------------------

@app.get("/api/leads/{lead_id}")
def get_lead(lead_id: int):

    with get_connection() as connection:

        row = connection.execute(
            "SELECT * FROM leads WHERE id = ?",
            (lead_id,)
        ).fetchone()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="Lead not found"
            )

        return dict(row)


# --------------------------------------------------
# 8. UPDATE LEAD STATUS
# --------------------------------------------------

@app.patch("/api/leads/{lead_id}/status")
def update_lead_status(
    lead_id: int,
    update: LeadStatusUpdate
):

    with get_connection() as connection:

        cursor = connection.execute("""
            UPDATE leads
            SET status = ?
            WHERE id = ?
        """, (update.status, lead_id))

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Lead not found"
            )

        row = connection.execute(
            "SELECT * FROM leads WHERE id = ?",
            (lead_id,)
        ).fetchone()

        return dict(row)

