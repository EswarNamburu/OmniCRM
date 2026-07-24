import os

os.environ["DATABASE_URL"] = "sqlite:///./test_crm.db"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app


@pytest.fixture(autouse=True)
def clean_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def customer_payload():
    return {
        "first_name": "Avery",
        "last_name": "Stone",
        "email": "avery@example.com",
        "company": "Northstar Labs",
        "role": "VP Sales",
        "status": "qualified",
        "value": "$24,000",
        "owner": "Jordan Lee",
    }
