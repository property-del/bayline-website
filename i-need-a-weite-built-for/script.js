const toggle = document.querySelector(".nav-toggle");
const nav = document.querySelector(".site-nav");
const enquiryForm = document.querySelector("#enquiry-form");
const formStatus = document.querySelector(".form-status");

if (toggle && nav) {
  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  nav.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
}

const setFormStatus = (message, type = "") => {
  if (!formStatus) return;
  formStatus.textContent = message;
  formStatus.dataset.type = type;
};

const formToLead = (form) => Object.fromEntries(new FormData(form).entries());

const storeLocalLead = (lead) => {
  const key = "bayline-enquiries";
  const current = JSON.parse(localStorage.getItem(key) || "[]");
  current.push({
    ...lead,
    createdAt: new Date().toISOString(),
  });
  localStorage.setItem(key, JSON.stringify(current));
};

if (enquiryForm) {
  enquiryForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!enquiryForm.checkValidity()) {
      enquiryForm.reportValidity();
      return;
    }

    const button = enquiryForm.querySelector("button[type='submit']");
    const lead = formToLead(enquiryForm);

    if (lead.company) return;

    setFormStatus("Sending your enquiry...", "pending");
    if (button) button.disabled = true;

    try {
      const response = await fetch(enquiryForm.action, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(lead),
      });

      const result = await response.json();

      if (!response.ok || !result.ok) {
        throw new Error(result.message || "Your enquiry could not be sent.");
      }

      enquiryForm.reset();
      setFormStatus(result.message || "Thanks. Your enquiry has been received.", "success");
    } catch (error) {
      if (window.location.protocol === "file:") {
        storeLocalLead(lead);
        enquiryForm.reset();
        setFormStatus("Saved on this device. Start the website server when you want live enquiry capture.", "success");
      } else {
        setFormStatus(error.message || "Your enquiry could not be sent. Please try again.", "error");
      }
    } finally {
      if (button) button.disabled = false;
    }
  });
}
