# Humber Mobility — Complete Project Flow Document

**Product:** Humber Mobility Service & Repair System  
**Stack:** Next.js (frontend) · Express/Node (backend) · MongoDB  
**API base:** `/api` (default port `4000`) · Frontend default `http://localhost:3000`  
**Document version:** March 2026 (post-audit fixes)

---

## 1. What Humber Is

Humber is an end-to-end operations platform for mobility scooter / vehicle **service, repair, sales, inventory, delivery, and customer communications**.

It covers:

1. Customer intake → service tickets → technician jobs → quotations → invoices  
2. Parts / product inventory → purchase → GRN / returns → marketplace stock  
3. Online / store sales orders → packing → rider delivery + live GPS  
4. Call logs, alerts, and notification channels  
5. Role-based portals for Admin, Technician, Customer, and Driver/Rider  

---

## 2. System Architecture (High Level)

```
┌─────────────────┐     JWT Bearer      ┌──────────────────────┐
│  Next.js Web UI │ ──────────────────► │  Express API (/api)  │
│  (port 3000)    │ ◄────────────────── │  (port 4000)         │
└─────────────────┘                     └──────────┬───────────┘
                                                   │
                                                   ▼
                                        ┌──────────────────────┐
                                        │  MongoDB (humber)    │
                                        └──────────────────────┘
                                                   │
                    ┌──────────────────────────────┼──────────────────────────────┐
                    ▼                              ▼                              ▼
             Uploads /static              Rider GPS pings                Email / OTP / AI
```

| Layer | Path | Notes |
|-------|------|--------|
| Frontend | `humber-updated/frontend` | App Router under `src/app` |
| Backend | `humber-updated/backend` | Routes mounted in `src/app.ts` |
| Auth | `POST /api/auth/login` | Returns `user` + `token`; role-specific IDs |
| Guards | `adminProtecter` / `technicianProtecter` / `generalProtecter` | Applied per route group |

---

## 3. Roles & Landing Flow

| Role | `roleId` (localStorage) | Login landing | Main UI |
|------|-------------------------|---------------|---------|
| **Admin** | `1` | `/dashboard` | Full admin sidebar (`permissions.ts`) |
| **Technician** | `2` | `/dashboard` | Technician dashboard + My Jobs / Tickets / Quotations |
| **Customer** | `3` | `/dashboard/customerDashboard` | Customer portal |
| **Driver / Rider** | `4` | `/dashboard/riders` | GPS / delivery context; tracking via `/api/rider-tracking` |

### Login sequence

```
User opens /auth/signIn
        │
        ▼
POST /api/auth/login  { email, password }
        │
        ▼
Backend resolves role:
  · Driver     → attach driverId
  · Technician → attach technicianId
  · Customer   → customer profile fields
  · Admin      → shop/admin token
        │
        ▼
Frontend stores:
  token, user, userId, roleId,
  technicianId? / driverId?
        │
        ▼
Role-based router.push (see table above)
```

### Password / recovery

- Setup password via email token (`setupPassword`)  
- Update password (authenticated)  
- Forget-password OTP flow: `/auth/forget-password` → verify OTP → update password  

---

## 4. Master Data Foundation (must exist before operations)

Admin configures these under **Master Data**, **Inventory Master Data**, and **System Setup**. Everything else depends on them.

### 4.1 Geography & customers

| Screen | Route | Purpose |
|--------|-------|---------|
| Country / City | `/dashboard/country`, `/dashboard/city` | Address masters |
| Addresses | `/dashboard/addresses` | Reusable address records |
| Customer Sources | `/dashboard/source` | How customers found you |
| Customers | `/dashboard/customerDashboard`, `/dashboard/customers` | Customer base |

### 4.2 Vehicles & service catalog

| Screen | Route | Purpose |
|--------|-------|---------|
| Vehicle Makes / Models | `/dashboard/vehiclebrands`, `/dashboard/vehiclemodals` | Scooter/vehicle catalog |
| Vehicles | `/dashboard/vehicles` | Customer vehicles |
| Services / Sub Services | `/dashboard/services`, `/dashboard/subservices` | Work catalog |
| Service Request Types | `/dashboard/services-request-type` | Ticket request typing |
| Priority Level | `/dashboard/priority-level` | Urgent / Normal etc. (`serviceRequestPrioprity`) |
| Service Zones | `/dashboard/service-zone` | Field coverage zones |
| Repair Status | `/dashboard/repairstatus` | Repair lifecycle labels |
| Job Types / Titles | `/dashboard/job-type`, `/dashboard/job-title` | Job taxonomy |
| Parts / Labour | `/dashboard/parts`, `/dashboard/labour` | Quotation line sources |
| Insurance Companies | `/dashboard/insurance` | Insurance masters |
| Contract Types | `/dashboard/contract-type` | Contract masters |

### 4.3 Ticket masters

| Screen | Route |
|--------|-------|
| Ticket Status | `/dashboard/ticket-masterdata/ticket-status` |
| Ticket Types | `/dashboard/ticket-masterdata/ticket-type` |
| Ticket Actions | `/dashboard/ticket-masterdata/ticket-actions` |
| Ticket Transitions | `/dashboard/ticket-masterdata/ticket-transition` |
| Ticket Reference Types | `/dashboard/ticket-masterdata/ticketReferenceTypes` |
| Departments | `/dashboard/ticket-masterdata/department` |
| Ticket Decisions | `/dashboard/ticket-decision` |
| Quotation Status | `/dashboard/ticket-qutation-status` |

### 4.4 Technician masters

| Screen | Route |
|--------|-------|
| Technician Roles | `/dashboard/technician-roles` |
| Technician Service Types | `/dashboard/technician-service` |
| Inspection Checklist | `/dashboard/technician-inspection` |
| Job Status | `/dashboard/technician-job-status` |

### 4.5 Inventory / supplier masters

Currencies, payment terms, order status, product channel/source, tax, units, warehouse status, colors, sizes, categories, product attributes, item conditions, proposed actions, business types, payment methods, pricing agreements, product & services, marketplace setup, suppliers.

### 4.6 Rider masters

| Screen | Route |
|--------|-------|
| Rider Availability | `/dashboard/availability` |
| Rider Vehicle Types | `/dashboard/rider-vehicle-type` |

### 4.7 System users

| Screen | Route |
|--------|-------|
| All Users | `/dashboard/allusers` |
| Roles / Types / Permissions | `/dashboard/User-roles`, `/dashboard/user-type`, `/dashboard/Permissions` |
| Login History | `/dashboard/login-history` |

---

## 5. Core Business Flow A — Service Ticket → Job → Invoice

This is the **primary service/repair lifecycle**.

```
┌──────────────┐     ┌──────────────┐     ┌─────────────────┐
│  Customer    │────►│ Create Ticket│────►│  All Tickets    │
│  + Vehicle   │     │  (Admin)     │     │  triage / assign│
└──────────────┘     └──────────────┘     └────────┬────────┘
                                                   │
                     ┌─────────────────────────────┼─────────────────────────────┐
                     ▼                             ▼                             ▼
            ┌────────────────┐          ┌──────────────────┐          ┌─────────────────┐
            │ Admin Quotation│          │ Create / Assign  │          │ Technician sees │
            │ /dashboard/    │          │ Technician Job   │          │ My Tickets/Jobs │
            │ quotation      │          │                  │          │                 │
            └───────┬────────┘          └────────┬─────────┘          └────────┬────────┘
                    │                            │                             │
                    │                            ▼                             ▼
                    │                   ┌──────────────────┐          ┌─────────────────┐
                    │                   │ Field work:      │◄────────►│ Tech quotation  │
                    │                   │ start/pause/     │          │ /dashboard/     │
                    │                   │ resume/complete  │          │ qutations       │
                    │                   │ + parts install  │          └────────┬────────┘
                    │                   │ + inspection     │                   │
                    │                   └────────┬─────────┘                   │
                    │                            │                             │
                    └────────────────────────────┼─────────────────────────────┘
                                                 ▼
                                        ┌─────────────────┐
                                        │ Customer Invoice│
                                        │ + Invoice Mgmt  │
                                        └─────────────────┘
```

### Step-by-step (Admin)

1. Ensure customer + vehicle exist.  
2. **Create Ticket** → `/dashboard/ticket-masterdata/createTicket`  
   - Sets status (OPEN), type, priority, department, vehicle, customer.  
3. Monitor **All Tickets** → `/dashboard/ticket-masterdata/allTickets`  
4. Optionally create **Admin Quotation** → `/dashboard/quotation`  
5. **Manage Technician** → register workforce → `/dashboard/manage-technician`  
6. **Technician Assignment / Jobs** → assign job from ticket/quotation  
7. Track **Record Activity** / job activities  
8. Raise **Customer Invoice** when work is billable  

### Step-by-step (Technician)

1. Login → Technician Dashboard (`roleId = 2`).  
2. **My Tickets** / **My Leading Jobs** / **Shared Jobs**.  
3. Accept / start job; log time via activity APIs.  
4. Create **technician quotation** with parts + labour.  
5. Vehicle inspection checklist.  
6. Complete job → status updates feed admin KPIs.  

### Key APIs (service domain)

| Area | Prefix (examples) |
|------|-------------------|
| Tickets | `/api/...` customer ticket base routes |
| Technician jobs (admin) | technician-jobs-by-admin |
| Job assignment | technician job assignment routes |
| Activities / time logs | technician activities + time logs |
| Technician dashboard tickets/jobs | `/api/technician-dashboard/...` |
| Quotations | ticket-quotations |
| Invoices | customer-job-invoices |

---

## 6. Core Business Flow B — Inventory → Purchase → Stock

```
Product Register / Catalog
        │
        ▼
Purchase Order  ──►  Goods Received (GRN)  ──►  Stock on hand
        │                                            │
        │                                            ├── Parts inventory (service use)
        │                                            ├── Marketplace allocation
        │                                            └── Sales order fulfilment
        ▼
Goods Return (if needed)
        │
        ▼
Supplier Ledger + Payments
```

### Screens

| Step | Route |
|------|-------|
| Inventory Dashboard | `/dashboard/inventory-dashboard` |
| Product Catalog / Listing / Register | `.../product-catalog`, `.../product`, `.../product-register` |
| Parts Inventory | `.../parts` |
| Purchase Orders | `.../product-Orders` (+ create PO) |
| Goods Received | `.../product-goods-received` |
| Goods Return | `.../product-goods-return` |
| Marketplace Distribution / Connections | `.../marketplace-distribution`, `.../marketplace-connections` |
| Reports | `.../inventory-dashboard/reports` |
| Suppliers | `/dashboard/suppliers` |

### Inventory management KPIs API

- `GET /api/inventory-management/summary` — KPIs, demand chart, warehouses, movements  
- `GET /api/inventory-management/products` — server-side search + pagination  

Growth % returns **null** when no KPI baseline exists (no synthetic fake growth).

---

## 7. Core Business Flow C — Sales Orders → Delivery → GPS

```
Marketplace / Website / Store / eBay / Amazon order
        │
        ▼
Sales Management (/dashboard/sales)
  · Filters: search, source, status, Last 7/14/30 days
  · KPIs + channel performance + AI chart
        │
        ├── Edit order (live inventory products + live riders)
        ├── Generate courier label
        └── Assign driver (/riders/available)
                │
                ▼
        Delivery Assignments
                │
                ▼
        Rider Management + Live GPS map
          POST/GET /api/rider-tracking  (Driver or Admin)
```

### Screens

| Step | Route |
|------|-------|
| All Orders | `/dashboard/sales` |
| Delivery Assignments | `/dashboard/delivery-assignments` |
| All Riders / Add Rider | `/dashboard/riders`, `/dashboard/AddRider` |

### Sales APIs

| Endpoint | Purpose |
|----------|---------|
| `GET /api/sales-management/summary` | KPIs, chart, channel performance, alerts |
| `GET /api/sales-management/orders?page&limit&search&source&status&days` | Server-side list |
| `PUT /api/sales-management/orders/:id` | Update status / driver / items |

---

## 8. Core Business Flow D — Communications & Call Logs

### Communications master

Configure channels → providers → provider config → modules → events → templates → alert rules → message alert setup → alert dashboard.

Routes under `/dashboard/channels`, `/dashboard/providers`, `/dashboard/notification-template`, `/dashboard/alert-rules`, `/dashboard/alert-dashboard`, etc.

### Call logs

| Screen | Route |
|--------|-------|
| Call Dashboard | `/dashboard/call-dashboard` |
| Call Logs | `/dashboard/call-logs` |
| Recordings | `/dashboard/recordings` |
| Follow-ups | `/dashboard/follow-ups` |
| Call Type / Status masters | `/dashboard/call-type`, `/dashboard/call-status` |

Flow: inbound/outbound call logged → status/type → optional recording → follow-up task → customer linkage.

---

## 9. Role Portals (what each person sees)

### 9.1 Admin (`roleId: 1`)

Full navigation from `frontend/src/data/permissions.ts`:

- Dashboard  
- Service Tickets (+ quotations, customers, invoices)  
- Sales Management  
- Technician ops (manage / assign / jobs / activity / requests)  
- Inventory System + Inventory Master Data  
- Rider Management  
- Vehicles  
- Master Data (large catalog)  
- System Users  
- Communication Master Data  
- Customer Call Logs  
- System Setup (suppliers, attributes, category, marketplace)  

### 9.2 Technician (`roleId: 2`)

- Dashboard (technician home)  
- My Leading Jobs  
- My Tickets  
- Create quotation  
- My Shared Jobs  

### 9.3 Customer (`roleId: 3`)

- Lands on Customer Dashboard  
- Ticket / service visibility as implemented in customer portal  

### 9.4 Driver (`roleId: 4`)

- Lands on Riders area  
- GPS share via rider-tracking APIs (phone-linked driver)  

---

## 10. End-to-End “Happy Path” Scenarios

### Scenario 1 — Breakdown repair

1. Admin creates customer + vehicle.  
2. Admin creates **Urgent** ticket.  
3. Admin assigns technician job for zone.  
4. Technician starts job, inspects vehicle, adds parts on quotation.  
5. Admin/tech approve quotation.  
6. Technician completes job.  
7. Admin issues customer invoice.  
8. Optional: parts depleted → reorder via Purchase Order → GRN.  

### Scenario 2 — Sell accessory online

1. Product exists in inventory with stock.  
2. Order appears in Sales Management (eBay/Amazon/Website/Store).  
3. Admin packs order, generates label.  
4. Admin assigns available rider.  
5. Rider delivers; GPS pings update map.  
6. Order marked Delivered; stock reduced via fulfilment path.  

### Scenario 3 — Restock warehouse

1. Low-stock / stock-alert on inventory dashboard.  
2. Create Purchase Order to supplier.  
3. Receive goods (GRN) → stock qty up.  
4. Optionally allocate to marketplace channels.  
5. Supplier ledger + payment recorded.  

### Scenario 4 — Call centre follow-up

1. Call logged with type/status.  
2. Follow-up scheduled.  
3. May create or update a service ticket.  
4. Notification/alert rule can fire on channel (SMS/email/etc.).  

---

## 11. Cross-Module Dependencies Map

```
Master Data ──► Tickets / Jobs / Quotations
     │
     ├──► Technicians (roles, zones, services)
     │
     ├──► Inventory (categories, tax, units, warehouses)
     │         │
     │         ├──► Sales fulfilment (products)
     │         └──► Service parts on quotations
     │
     ├──► Riders (vehicle types, availability)
     │         └──► Sales delivery assignment + GPS
     │
     └──► Communications (modules/events)
               └──► Ticket / job / order notifications
```

---

## 12. Auth, Security & Tenancy Notes

- JWT in `Authorization: Bearer <token>`.  
- Shop/admin context via middleware (`shopId` on many admin stats).  
- Soft-delete pattern common (`isDeleted: false` filters).  
- Uploads served from `/uploads`.  
- Mobile OTP routes exist for mobile customer/auth extensions.  

---

## 13. Frontend ↔ Backend Convention

| Concern | Pattern |
|---------|---------|
| Lists | Prefer server `page`, `limit`, `search` (sales, inventory products, users) |
| Debounce | ~250–300ms on search inputs |
| Role nav | `permissions.ts` `roleId` arrays |
| Env | `NEXT_PUBLIC_API_BASE_URL` → backend `/api` |
| Backend restart | Nest/Express process managed in VS Code (not Cursor) for this repo |

---

## 14. Module Route Index (Admin sidebar)

### Service Ticket
- All Tickets, Customer Quotation, Create Ticket, Customers, Customer Invoice, Invoice Management  

### Sales
- All Orders, Delivery Assignments  

### Technician
- Manage Technician, Assignment, Jobs, Record Activity, Activities, Requests  

### Inventory System
- Dashboard, Catalog, Registration, Listing, Parts, POs, GRN, Returns, Marketplace Distribution/Connections, Reports  

### Inventory Master Data
- Currencies, Payment Terms, Order Status, Product Channel/Source, Proposed Actions, Item Conditions, Tax, Units, Warehouse Status, Colors, Sizes  

### Rider
- All Riders, Add Rider  

### Master Data
- Vehicle Makes/Models, Repair Status, Services/Sub-services, Country/City, Customer Sources, Technician Roles, Priority, Zones, Payment Method, Pricing Agreement, Business Types, Product & Services, Icons, Job Titles, Ticket masters, Job Types, Service Request Type, Contract Types, Tech service/inspection/job status, Ticket Decisions, Insurance, Quotation Status, Parts, Rider Availability/Vehicle Types, Labour Rates  

### System Users
- All Users, Roles, User Types, Login History, Permissions  

### Communications
- Alert Dashboard, Channels, Providers, Config Fields/Configuration, Events, Alert Setup List, Message Alert Setup, Notification Templates, Module, Alert Rules  

### Call Logs
- Call Dashboard, Logs, Recordings, Follow-ups, Call Type, Call Status  

### System Setup
- Suppliers, Product Attribute, Category, Marketplace Setup  

---

## 15. Data Flow Summary (one page)

```
                    ┌──────────── AUTH ────────────┐
                    │ Admin / Tech / Customer /    │
                    │ Driver  → JWT + role landing │
                    └──────────────┬───────────────┘
                                   │
     ┌─────────────────────────────┼─────────────────────────────┐
     ▼                             ▼                             ▼
 SERVICE DOMAIN              COMMERCE DOMAIN              OPS DOMAIN
 Tickets → Jobs →            Inventory → PO/GRN →         Riders GPS
 Quotes → Invoices           Sales Orders → Delivery      Call Logs
                                                      Communications
```

---

## 16. Suggested Demo Walkthrough Order

1. Login as **Admin** → Dashboard  
2. Peek Master Data (status, priority, zone)  
3. Create/open a **Ticket** → assign **Technician Job**  
4. Login as **Technician** → start job → quotation  
5. Back to Admin → invoice  
6. Inventory dashboard → products → create PO → GRN  
7. Sales → filter last 7 days → assign rider  
8. Riders map (GPS empty-state if no pings)  
9. Call dashboard / communications briefly  

---

## 17. Related Code Map (for developers)

| Topic | Primary locations |
|-------|-------------------|
| Nav / roles | `frontend/src/data/permissions.ts` |
| Login redirect | `frontend/src/app/auth/signIn/Login.tsx` |
| Dashboard role switch | `frontend/src/app/dashboard/page.tsx` |
| API mount | `backend/src/app.ts` |
| Auth | `backend/src/controllers/auth.controller.ts` |
| Sales | `.../sales-management/*` + `frontend/.../(sales-management)/sales` |
| Inventory mgmt | `.../inventory/inventory.mgmt.*` + inventory-dashboard UI |
| Technician stats | `technician.statis.controller.ts` + manage-technician UI |
| Rider GPS | `rider-tracking` routes + Rider GPS map |
| Tickets | ticket-management-system-routes + ticket-masterdata UI |

---

## 18. Document Control

| Item | Value |
|------|--------|
| Project folder | `humber-updated` |
| Audience | Product, QA, new developers |
| Scope | Full platform flow (not single-module only) |
| Out of scope | Hospital HMS / HR SaaS monorepo siblings |

---

*End of Humber Complete Flow Document*
