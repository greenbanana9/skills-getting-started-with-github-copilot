import copy

import pytest
from fastapi.testclient import TestClient

from src.app import app, activities

client = TestClient(app)

INITIAL_ACTIVITIES = {
    name: {
        "description": details["description"],
        "schedule": details["schedule"],
        "max_participants": details["max_participants"],
        "participants": list(details["participants"]),
    }
    for name, details in activities.items()
}


@pytest.fixture(autouse=True)
def reset_activities():
    activities.clear()
    for name, details in copy.deepcopy(INITIAL_ACTIVITIES).items():
        activities[name] = details
    yield


def test_get_activities_returns_200_and_all_activities():
    response = client.get("/activities")

    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, dict)
    assert set(data.keys()) == set(INITIAL_ACTIVITIES.keys())
    assert data["Chess Club"]["description"] == "Learn strategies and compete in chess tournaments"


def test_signup_for_activity_adds_participant():
    activity_name = "Chess Club"
    new_email = "teststudent@mergington.edu"

    response = client.post(f"/activities/{activity_name}/signup?email={new_email}")

    assert response.status_code == 200
    assert response.json()["message"] == f"Signed up {new_email} for {activity_name}"
    assert new_email in activities[activity_name]["participants"]


def test_signup_for_activity_duplicate_returns_400():
    activity_name = "Chess Club"
    existing_email = activities[activity_name]["participants"][0]

    response = client.post(f"/activities/{activity_name}/signup?email={existing_email}")

    assert response.status_code == 400
    assert response.json()["detail"] == "Student already signed up for this activity"


def test_remove_participant_from_activity():
    activity_name = "Soccer Team"
    participant_email = activities[activity_name]["participants"][0]

    response = client.delete(f"/activities/{activity_name}/participants?email={participant_email}")

    assert response.status_code == 200
    assert response.json()["message"] == f"Removed {participant_email} from {activity_name}"
    assert participant_email not in activities[activity_name]["participants"]


@pytest.mark.parametrize(
    "activity_name, email, expected_status, expected_detail",
    [
        ("Nonexistent Club", "user@mergington.edu", 404, "Activity not found"),
        ("Chess Club", "missing@mergington.edu", 404, "Participant not found"),
    ],
)
def test_remove_participant_returns_error_for_invalid_requests(activity_name, email, expected_status, expected_detail):
    response = client.delete(f"/activities/{activity_name}/participants?email={email}")

    assert response.status_code == expected_status
    assert response.json()["detail"] == expected_detail
