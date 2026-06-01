const statusEl = document.querySelector(".admin-status");
const leadsBody = document.querySelector("#leads-body");

const formatDate = (value) => {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
};

const setStatus = (message, type = "") => {
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.dataset.type = type;
};

const renderLeads = (leads) => {
  if (!leadsBody) return;

  leadsBody.innerHTML = "";

  if (!leads.length) {
    setStatus("No enquiries have been submitted yet.");
    return;
  }

  setStatus(`${leads.length} enquiry${leads.length === 1 ? "" : "ies"} found.`, "success");

  for (const lead of leads) {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${formatDate(lead.createdAt)}</td>
      <td>${escapeHtml(lead.name)}</td>
      <td>
        <a href="mailto:${escapeAttribute(lead.email)}">${escapeHtml(lead.email)}</a>
        ${lead.phone ? `<br /><a href="tel:${escapeAttribute(lead.phone)}">${escapeHtml(lead.phone)}</a>` : ""}
      </td>
      <td>${escapeHtml(lead.interest)}</td>
      <td>${escapeHtml(lead.message)}</td>
    `;
    leadsBody.append(row);
  }
};

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[char]);

const escapeAttribute = (value = "") => encodeURIComponent(String(value).trim());

const loadLeads = async () => {
  try {
    const response = await fetch("/api/enquiries");
    if (!response.ok) throw new Error("Could not load enquiries.");
    const leads = await response.json();
    renderLeads(leads);
  } catch {
    setStatus("Start the website with the local server to view saved enquiries.", "error");
  }
};

loadLeads();
