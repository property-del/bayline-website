const staysGrid = document.querySelector("#stays-grid");
const listingStatus = document.querySelector(".listing-status");

const setListingStatus = (message, type = "") => {
  if (!listingStatus) return;
  listingStatus.textContent = message;
  listingStatus.dataset.type = type;
};

const escapeText = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[char]);

const platformLink = (url, label) => {
  if (!url) return "";
  return `<a class="button platform-button" href="${escapeText(url)}" target="_blank" rel="noopener">${label}</a>`;
};

const renderPhotoMosaic = (listing) => {
  const photos = Array.isArray(listing.photos) ? listing.photos.filter(Boolean) : [];
  const leadImage = listing.image || photos[0];

  if (!leadImage) {
    return `<div class="stay-placeholder" aria-hidden="true"><span>${escapeText(listing.area || "Bayline")}</span></div>`;
  }

  const thumbnails = photos.slice(1, 4);
  const thumbMarkup = thumbnails
    .map((photo) => `<img src="${escapeText(photo)}" alt="" loading="lazy" />`)
    .join("");

  return `
    <div class="stay-mosaic">
      <img class="stay-lead-image" src="${escapeText(leadImage)}" alt="${escapeText(listing.name)}" />
      ${thumbMarkup ? `<div class="stay-thumbs">${thumbMarkup}</div>` : ""}
      ${photos.length ? `<span class="photo-count">${photos.length} photos</span>` : ""}
    </div>
  `;
};

const renderListings = (listings) => {
  if (!staysGrid) return;
  staysGrid.innerHTML = "";

  if (!listings.length) {
    setListingStatus(
      "Add your Airbnb and Booking.com listing details to listings.json and they will appear here.",
      "empty"
    );
    return;
  }

  setListingStatus(`${listings.length} stay${listings.length === 1 ? "" : "s"} available.`, "success");

  for (const listing of listings) {
    const card = document.createElement("article");
    card.className = "stay-card";
    const features = Array.isArray(listing.features) ? listing.features : [];
    const featureMarkup = features
      .map((feature) => `<li>${escapeText(feature)}</li>`)
      .join("");

    card.innerHTML = `
      <div class="stay-media">${renderPhotoMosaic(listing)}</div>
      <div class="stay-content">
        <div class="stay-meta">
          ${listing.area ? `<span>${escapeText(listing.area)}</span>` : ""}
          ${listing.bedrooms ? `<span>${escapeText(listing.bedrooms)}</span>` : ""}
          ${listing.guests ? `<span>${escapeText(listing.guests)}</span>` : ""}
          ${listing.rating ? `<span>${escapeText(listing.rating)}</span>` : ""}
        </div>
        <h3>${escapeText(listing.name)}</h3>
        <p>${escapeText(listing.description)}</p>
        ${featureMarkup ? `<ul class="stay-features">${featureMarkup}</ul>` : ""}
        <div class="platform-actions">
          ${platformLink(listing.airbnbUrl, "View on Airbnb")}
          ${platformLink(listing.bookingUrl, "View on Booking.com")}
        </div>
      </div>
    `;
    staysGrid.append(card);
  }
};

const loadListings = async () => {
  try {
    const response = await fetch("listings.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load listings.");
    const listings = await response.json();
    renderListings(Array.isArray(listings) ? listings : []);
  } catch {
    setListingStatus("Listings could not be loaded. Please check listings.json.", "error");
  }
};

loadListings();
