const http = require("http");
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");

const root = __dirname;
const dataDir = path.join(root, "data");
const leadsFile = path.join(dataDir, "enquiries.json");
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || "0.0.0.0";
const publicDomain = process.env.PUBLIC_DOMAIN || "www.bayline.uk";
const adminPassword = process.env.ADMIN_PASSWORD || "";

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".json": "application/json; charset=utf-8",
};

const interests = new Set([
  "Property investment deals",
  "Refurbishment management",
  "Airbnb or serviced accommodation",
  "Guaranteed rent for landlords",
]);

const ensureDataFile = async () => {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(leadsFile);
  } catch {
    await fs.writeFile(leadsFile, "[]\n");
  }
};

const readLeads = async () => {
  await ensureDataFile();
  const contents = await fs.readFile(leadsFile, "utf8");
  return JSON.parse(contents || "[]");
};

const writeLeads = async (leads) => {
  await ensureDataFile();
  await fs.writeFile(leadsFile, `${JSON.stringify(leads, null, 2)}\n`);
};

const readBody = (request) =>
  new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 100_000) {
        request.destroy();
        reject(new Error("Request too large."));
      }
    });
    request.on("end", () => resolve(body));
    request.on("error", reject);
  });

const send = (response, status, body, contentType = "application/json; charset=utf-8") => {
  response.writeHead(status, {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
  });
  response.end(body);
};

const sendJson = (response, status, payload) => {
  send(response, status, JSON.stringify(payload), "application/json; charset=utf-8");
};

const redirectToCanonicalDomain = (request, response) => {
  const requestHost = request.headers.host || "";
  const hostname = requestHost.split(":")[0];

  if (hostname === "bayline.uk") {
    response.writeHead(301, {
      Location: `https://${publicDomain}${request.url}`,
    });
    response.end();
    return true;
  }

  return false;
};

const isProtectedPath = (request) =>
  request.url === "/admin.html" ||
  request.url === "/api/enquiries" ||
  request.url === "/api/enquiries.csv";

const isAdminRequestAllowed = (request) => {
  if (request.method === "POST" && request.url === "/api/enquiries") return true;
  if (!adminPassword) return true;

  const header = request.headers.authorization || "";
  const expected = `Basic ${Buffer.from(`admin:${adminPassword}`).toString("base64")}`;
  return header === expected;
};

const requireAdminAuth = (request, response) => {
  if (!isProtectedPath(request) || isAdminRequestAllowed(request)) return false;

  response.writeHead(401, {
    "Content-Type": "text/plain; charset=utf-8",
    "WWW-Authenticate": 'Basic realm="Bayline Leads"',
    "Cache-Control": "no-store",
  });
  response.end("Admin password required.");
  return true;
};

const clean = (value) => String(value || "").trim().replace(/\s+/g, " ");

const validateLead = (payload) => {
  const lead = {
    name: clean(payload.name),
    email: clean(payload.email).toLowerCase(),
    phone: clean(payload.phone),
    interest: clean(payload.interest),
    message: String(payload.message || "").trim(),
  };

  if (clean(payload.company)) return { spam: true };
  if (lead.name.length < 2) return { error: "Please enter your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) return { error: "Please enter a valid email address." };
  if (lead.phone && !/^[+()\d\s-]{7,24}$/.test(lead.phone)) return { error: "Please enter a valid phone number." };
  if (!interests.has(lead.interest)) return { error: "Please choose what you are interested in." };
  if (lead.message.length < 10) return { error: "Please add a little more detail to your message." };
  if (lead.message.length > 2000) return { error: "Please keep your message under 2,000 characters." };

  return { lead };
};

const csvEscape = (value) => `"${String(value || "").replace(/"/g, '""')}"`;

const asCsv = (leads) => {
  const rows = [["Date", "Name", "Email", "Phone", "Interest", "Message"]];
  for (const lead of leads) {
    rows.push([lead.createdAt, lead.name, lead.email, lead.phone, lead.interest, lead.message]);
  }
  return `${rows.map((row) => row.map(csvEscape).join(",")).join("\n")}\n`;
};

const serveFile = async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const filePath = path.normalize(path.join(root, pathname));

  if (!filePath.startsWith(root) || filePath.includes(`${path.sep}data${path.sep}`)) {
    send(response, 403, "Forbidden", "text/plain; charset=utf-8");
    return;
  }

  try {
    const contents = await fs.readFile(filePath);
    const contentType = mimeTypes[path.extname(filePath)] || "application/octet-stream";
    response.writeHead(200, { "Content-Type": contentType });
    response.end(contents);
  } catch {
    send(response, 404, "Not found", "text/plain; charset=utf-8");
  }
};

const handleApi = async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (request.method === "GET" && url.pathname === "/api/enquiries") {
    const leads = await readLeads();
    sendJson(response, 200, leads.slice().reverse());
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/enquiries.csv") {
    const leads = await readLeads();
    send(response, 200, asCsv(leads), "text/csv; charset=utf-8");
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/enquiries") {
    const body = await readBody(request);
    const payload = JSON.parse(body || "{}");
    const result = validateLead(payload);

    if (result.spam) {
      sendJson(response, 200, { ok: true });
      return;
    }

    if (result.error) {
      sendJson(response, 400, { ok: false, message: result.error });
      return;
    }

    const leads = await readLeads();
    const lead = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      ...result.lead,
    };
    leads.push(lead);
    await writeLeads(leads);
    sendJson(response, 201, { ok: true, message: "Thanks. Your enquiry has been received." });
    return;
  }

  sendJson(response, 404, { ok: false, message: "Not found." });
};

const server = http.createServer(async (request, response) => {
  try {
    if (redirectToCanonicalDomain(request, response)) return;
    if (requireAdminAuth(request, response)) return;

    if (request.url === "/healthz") {
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.url.startsWith("/api/")) {
      await handleApi(request, response);
      return;
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      send(response, 405, "Method not allowed", "text/plain; charset=utf-8");
      return;
    }

    await serveFile(request, response);
  } catch (error) {
    console.error(error);
    sendJson(response, 500, { ok: false, message: "Something went wrong. Please try again." });
  }
});

server.listen(port, host, () => {
  console.log(`Bayline website running at http://localhost:${port}`);
});
