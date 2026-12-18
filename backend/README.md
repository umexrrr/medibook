# MediBook Backend (FastAPI + SQLAlchemy + Alembic)

## Commands

```bash
# Activate virtual environment
.\.venv\Scripts\activate

# Run migrations
alembic upgrade head

# Seed demo data
python -m app.utils.seed

# Run development server
uvicorn app.main:app --reload --port 8000

# Run tests
pytest -v
```
