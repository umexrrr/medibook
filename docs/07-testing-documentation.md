# Testing Documentation

## Automated Test Suite (Pytest)

The backend includes an automated test suite under `backend/app/tests/` using `pytest` and FastAPI's `TestClient` against an isolated test database seeded with demo records.

### Test Coverage

1. **`test_auth.py`**
   - Valid patient registration & JWT issuance.
   - Duplicate email registration rejection (`409 Conflict`).
   - Valid login and invalid password rejection (`401 Unauthorized`).
   - Unauthenticated access rejection (`401`) and cross-role access restriction (`403 Forbidden`).

2. **`test_doctors.py`**
   - Doctor registration defaults to `pending` and is hidden from public `/api/doctors`.
   - Admin approval makes the doctor publicly discoverable and bookable.
   - Doctor weekly availability and blocked date management.

3. **`test_appointments.py`**
   - Valid future slot booking (`201 Created`).
   - Concurrent/duplicate slot double-booking prevention (`409 Conflict`).
   - Booking outside working hours (`400 Bad Request`).
   - Booking during configured break window (`400 Bad Request`).
   - Booking on a doctor's blocked date (`400 Bad Request`).
   - Rescheduling to a new valid slot (`200 OK`).
   - Doctor confirmation (`Confirmed`) and Demo Payment (`Success`).
   - Cancellation releases the slot so another patient can book it.

4. **`test_admin.py`**
   - Admin analytics endpoint accuracy.
   - CSV appointment report export.
   - Specialization creation and safe deletion.

### Running Tests
```bash
cd backend
.\.venv\Scripts\pytest.exe -v
```
