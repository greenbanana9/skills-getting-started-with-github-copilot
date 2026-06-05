document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  let activities = {};

  function showMessage(text, type) {
    messageDiv.textContent = text;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");

    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities", { cache: "no-store" });
      const activitiesData = await response.json();
      activities = activitiesData;

      // Clear loading message
      activitiesList.innerHTML = "";
      activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <button type="button" class="toggle-participants-button">View participants</button>
          <div class="participants-section hidden">
            <p><strong>Participants:</strong></p>
            <ul class="participants-list">
              ${details.participants.length > 0
                ? details.participants.map((participant) => `
                    <li>
                      <span class="participant-name">${participant}</span>
                      <button type="button" class="remove-participant-button" data-activity="${encodeURIComponent(name)}" data-email="${encodeURIComponent(participant)}" aria-label="Remove ${participant}">
                        ×
                      </button>
                    </li>`).join("")
                : `<li class="no-participants">No participants yet</li>`}
            </ul>
          </div>
        `;

        const toggleButton = activityCard.querySelector(".toggle-participants-button");
        const participantsSection = activityCard.querySelector(".participants-section");
        const removeButtons = activityCard.querySelectorAll(".remove-participant-button");

        toggleButton.addEventListener("click", () => {
          const isHidden = participantsSection.classList.toggle("hidden");
          toggleButton.textContent = isHidden ? "View participants" : "Hide participants";
        });

        removeButtons.forEach((button) => {
          button.addEventListener("click", async () => {
            const activityName = decodeURIComponent(button.dataset.activity);
            const email = decodeURIComponent(button.dataset.email);

            try {
              const response = await fetch(
                `/activities/${encodeURIComponent(activityName)}/participants?email=${encodeURIComponent(email)}`,
                { method: "DELETE" }
              );

              const result = await response.json();
              if (!response.ok) {
                throw new Error(result.detail || "Failed to remove participant.");
              }

              showMessage(result.message, "success");
              await fetchActivities();
            } catch (error) {
              console.error("Error removing participant:", error);
              showMessage(error.message || "Unable to remove participant.", "error");
            }
          });
        });

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    
    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    // Check if student is already signed up for the activity
    const activityDetails = activities[activity];
    if (activityDetails && activityDetails.participants.includes(email)) {
      messageDiv.textContent = "You are already signed up for this activity.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      return;
    }

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
