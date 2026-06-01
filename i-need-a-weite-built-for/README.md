# Bayline Property Group Website

## Run the working site

Start the local website server:

```sh
node server.js
```

Then open:

```text
http://localhost:4173
```

Investor page:

```text
http://localhost:4173/investors.html
```

Landlords page:

```text
http://localhost:4173/landlords.html
```

Refurbishments page:

```text
http://localhost:4173/refurbishments.html
```

Stays page:

```text
http://localhost:4173/stays.html
```

## Add Airbnb and Booking.com listings

Edit `listings.json`. Add one object per property:

```json
[
  {
    "name": "Example Bayline Stay",
    "area": "South Coast",
    "bedrooms": "2 bedrooms",
    "guests": "4 guests",
    "description": "A well-presented short-stay property close to local amenities.",
    "image": "assets/example-stay.jpg",
    "airbnbUrl": "https://www.airbnb.co.uk/rooms/example",
    "bookingUrl": "https://www.booking.com/hotel/gb/example.html"
  }
]
```

Leave `image`, `airbnbUrl`, or `bookingUrl` blank if one is not ready yet.

## Use the domain

This website is ready to run at:

```text
https://www.bayline.uk
```

To put it live, host this folder on a Node-capable host such as Render, Railway, Fly.io, DigitalOcean, or a VPS. Set these environment variables on the host:

```text
PUBLIC_DOMAIN=www.bayline.uk
ADMIN_PASSWORD=choose-a-private-password
PORT=4173
```

Then point the domain DNS at the host:

```text
www.bayline.uk  CNAME  your-host-provided-domain
bayline.uk      redirect/alias to https://www.bayline.uk
```

The server redirects `bayline.uk` visitors to `www.bayline.uk`.

## View enquiries

Submitted contact form enquiries are saved to:

```text
data/enquiries.json
```

Open the lead inbox at:

```text
http://localhost:4173/admin.html
```

When `ADMIN_PASSWORD` is set, use:

```text
username: admin
password: your ADMIN_PASSWORD
```

You can also download enquiries as a CSV from:

```text
http://localhost:4173/api/enquiries.csv
```
