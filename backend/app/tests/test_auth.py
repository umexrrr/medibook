from app.tests.conftest import get_auth_headers


def test_patient_registration_and_duplicate_blocked(client):
    payload = {
        "email": "new.patient.test@medibook.demo",
        "password": "StrongPassword123",
        "full_name": "Test Patient Alpha",
        "phone": "+91-9111111111",
    }
    resp = client.post("/api/auth/register/patient", json=payload)
    assert resp.status_code == 201
    data = resp.json()
    assert data["user"]["email"] == "new.patient.test@medibook.demo"
    assert data["user"]["role"] == "patient"
    assert "access_token" in data

    # Duplicate email must fail with 409 Conflict
    dup_resp = client.post("/api/auth/register/patient", json=payload)
    assert dup_resp.status_code == 409


def test_login_success_and_wrong_password(client):
    ok_resp = client.post(
        "/api/auth/login",
        json={"email": "patient1@medibook.demo", "password": "Patient@123"},
    )
    assert ok_resp.status_code == 200
    assert ok_resp.json()["user"]["role"] == "patient"

    bad_resp = client.post(
        "/api/auth/login",
        json={"email": "patient1@medibook.demo", "password": "WrongPassword!"},
    )
    assert bad_resp.status_code == 401


def test_unauthorized_and_role_based_access(client):
    # Unauthenticated access to protected route
    unauth = client.get("/api/appointments/my")
    assert unauth.status_code == 401

    # Patient cannot access admin analytics
    patient_headers = get_auth_headers(client, "patient1@medibook.demo", "Patient@123")
    forbidden = client.get("/api/reports/analytics", headers=patient_headers)
    assert forbidden.status_code == 403

    # Patient cannot access doctor availability editor
    forbidden_doc = client.get("/api/availability/me", headers=patient_headers)
    assert forbidden_doc.status_code == 403
