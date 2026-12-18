from app.tests.conftest import get_auth_headers


def test_admin_analytics_and_csv_export(client):
    admin_headers = get_auth_headers(client, "admin@medibook.demo", "Admin@123")

    analytics = client.get("/api/reports/analytics", headers=admin_headers)
    assert analytics.status_code == 200
    data = analytics.json()
    assert data["total_patients"] >= 15
    assert data["approved_doctors"] >= 10

    csv_resp = client.get("/api/reports/export/appointments.csv", headers=admin_headers)
    assert csv_resp.status_code == 200
    assert "Appointment Code" in csv_resp.text


def test_admin_specialization_crud(client):
    admin_headers = get_auth_headers(client, "admin@medibook.demo", "Admin@123")

    create_resp = client.post(
        "/api/specializations",
        headers=admin_headers,
        json={"name": "Ophthalmology", "description": "Eye care", "icon_name": "Eye"},
    )
    assert create_resp.status_code == 201
    spec_id = create_resp.json()["id"]

    del_resp = client.delete(f"/api/specializations/{spec_id}", headers=admin_headers)
    assert del_resp.status_code == 200
