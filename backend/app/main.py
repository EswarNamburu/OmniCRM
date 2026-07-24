from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Query, Response, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import ai, models, schemas
from .database import Base, engine, get_db


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Orbit CRM API",
    version="1.0.0",
    description="Customer relationship management API with an AI sales copilot.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_customer_or_404(customer_id: int, db: Session) -> models.Customer:
    customer = db.get(models.Customer, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


def add_activity(db: Session, customer_id: int, kind: str, title: str, detail: str | None = None):
    db.add(models.Activity(customer_id=customer_id, kind=kind, title=title, detail=detail))


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/customers", response_model=schemas.CustomerRead, status_code=status.HTTP_201_CREATED)
def create_customer(payload: schemas.CustomerCreate, db: Session = Depends(get_db)):
    customer = models.Customer(**payload.model_dump())
    db.add(customer)
    try:
        db.flush()
        add_activity(db, customer.id, "customer_created", "Customer added to CRM")
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A customer with this email already exists")
    db.refresh(customer)
    return customer


@app.get("/customers", response_model=schemas.CustomerList)
def list_customers(
    search: str | None = None,
    customer_status: str | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    filters = []
    if search:
        term = f"%{search}%"
        filters.append(
            or_(
                models.Customer.first_name.ilike(term),
                models.Customer.last_name.ilike(term),
                models.Customer.email.ilike(term),
                models.Customer.company.ilike(term),
            )
        )
    if customer_status:
        filters.append(models.Customer.status == customer_status)
    query = select(models.Customer).where(*filters)
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    items = db.scalars(
        query.order_by(models.Customer.updated_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@app.get("/customer/{customer_id}", response_model=schemas.CustomerRead)
def get_customer(customer_id: int, db: Session = Depends(get_db)):
    return get_customer_or_404(customer_id, db)


@app.put("/customer/{customer_id}", response_model=schemas.CustomerRead)
def update_customer(
    customer_id: int, payload: schemas.CustomerUpdate, db: Session = Depends(get_db)
):
    customer = get_customer_or_404(customer_id, db)
    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(customer, field, value)
    add_activity(
        db,
        customer_id,
        "customer_updated",
        "Customer details updated",
        ", ".join(changes.keys()) or "No field changes",
    )
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A customer with this email already exists")
    db.refresh(customer)
    return customer


@app.delete("/customer/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_customer(customer_id: int, db: Session = Depends(get_db)):
    customer = get_customer_or_404(customer_id, db)
    db.delete(customer)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.post("/notes", response_model=schemas.NoteRead, status_code=status.HTTP_201_CREATED)
def create_note(payload: schemas.NoteCreate, db: Session = Depends(get_db)):
    get_customer_or_404(payload.customer_id, db)
    note = models.Note(**payload.model_dump())
    db.add(note)
    add_activity(db, payload.customer_id, "note_added", "Note added", payload.content[:200])
    db.commit()
    db.refresh(note)
    return note


@app.get("/notes/{customer_id}", response_model=list[schemas.NoteRead])
def list_notes(customer_id: int, db: Session = Depends(get_db)):
    get_customer_or_404(customer_id, db)
    return db.scalars(
        select(models.Note)
        .where(models.Note.customer_id == customer_id)
        .order_by(models.Note.created_at.desc())
    ).all()


@app.get("/timeline/{customer_id}", response_model=list[schemas.ActivityRead])
def timeline(customer_id: int, db: Session = Depends(get_db)):
    get_customer_or_404(customer_id, db)
    return db.scalars(
        select(models.Activity)
        .where(models.Activity.customer_id == customer_id)
        .order_by(models.Activity.created_at.desc())
    ).all()


@app.post("/ai/{feature}/{customer_id}", response_model=schemas.AIResponse)
async def ai_action(
    feature: str,
    customer_id: int,
    payload: schemas.AIRequest,
    db: Session = Depends(get_db),
):
    if feature not in ai.PROMPTS:
        raise HTTPException(status_code=404, detail="Unknown AI feature")
    customer = get_customer_or_404(customer_id, db)
    notes = list(
        db.scalars(
            select(models.Note)
            .where(models.Note.customer_id == customer_id)
            .order_by(models.Note.created_at.desc())
        ).all()
    )
    try:
        result, provider = await ai.generate(
            feature, customer, notes, payload.instruction, payload.meeting_transcript
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"AI provider error: {exc}") from exc
    add_activity(db, customer_id, "ai_generated", f"AI: {feature.replace('-', ' ').title()}")
    db.commit()
    return {"feature": feature, "result": result, "provider": provider}
