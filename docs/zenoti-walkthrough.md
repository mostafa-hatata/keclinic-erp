# Zenoti walkthrough (read-only, 9 Dec 2026)

Looked at a client's live Zenoti account (Saudi, SAR) in read-only mode: menus and settings pages only.
No setting was changed and no patient data was recorded.

## Main navigation
Admin dashboard, Employees, Marketing, Lead generation, Inventory, Master data, Guests, Appointment book,
Reports, Data and insights, Billing and payments, AI Digital Marketer, Marketplace, Configuration.

## Admin dashboard
Day/week tiles: appointments, collections, sales, liabilities sold, provider utilisation, guest feedback,
bookings, product sales; "appointments by status" chart; tips banners ("peak-days premium" pricing).

## Configuration (the real feature map)
Business details, Services, Products, Memberships, Packages, Appointments, POS, Online booking,
Employee mobile apps, Employee, Guests, Loyalty program, Gift cards, Marketing, Opportunities (sales pipeline),
Notifications, Payments, Inventory, Reports, Integrations, Forms, Photo management, Setup dashboards.

- **Business setup**: feature toggles (sell memberships, packages, gift cards), financial lock and tax groups,
  default owners, bulk import/export, rooms, facilities, equipment with capacity rules, franchise royalty,
  optional custom fields, business units with revenue targets (e.g. skin care, hair).
- **Appointments**: booking wizard that shows free slots by service and provider, parallel services, bulk booking,
  employee check-in rules, configurable toolbar, reason lists (cancellation, deletion, turnaway, no-show, refund),
  no-show and cancellation fees, appointment categories with colours, queue mode, kiosk mode,
  redesigned appointment book on tablet and phone, structured register (cash drawer) management.
- **Forms**: custom forms, guest custom fields, service custom fields, custom lists.
- **Photo management**: file tags. **Opportunities**: custom fields and sales stage rules.

## Reports
176 built-in reports in 11 groups: Business, Daily, Employee, Finance, Integration, Inventory, Loyalty,
Marketing, Operational, Opportunities, Payments. Notable ones:
- Liability reports for packages, memberships, gift cards, loyalty points, prepaid cards.
- **Fiscal Compliance**: invoices that failed posting to ZATCA's Fatoora platform (so Zenoti supports ZATCA).
- Register closure, petty cash, sales accrual vs cash, sales tax, service profitability, cost of goods.
- Employee KPI, utilisation, commissions, attendance, punctuality.
- Guest retention, new guests, birthdays, referral effectiveness, opt-outs, feedback.
- Turnaways, waitlist, campaign effectiveness, opportunity conversion.

## Takeaways for KeClinic
1. Copy: reason lists for every lost appointment (no-show, cancel, turnaway) feed retention reports.
2. Copy: liability reports for packages and prepaid balances; aesthetics clinics need these.
3. Copy: rooms, equipment and facilities as bookable resources with capacity.
4. Copy: register closure (daily cash close) with an audit trail.
5. Avoid: 176 reports and hundreds of settings overwhelm small clinics. Ship 10 clear reports and smart defaults,
   hide advanced settings behind "Advanced".
6. Avoid: English-only, US-centric wording (guests, tips, ACH). Use clinic language in Arabic.
