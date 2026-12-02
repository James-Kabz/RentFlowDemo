# Rentflow demo

Rentflow is a Next.js prototype for cashless, flexible rent payments. It uses fictional Kenyan rental data and a fixed demo date of 8 December 2026. Changes are stored in the current browser.

## Run locally

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm run build` to create a static export in `out/`.

## Client walkthrough

1. Open **Collections overview** in Urban Living to review billed, collected, outstanding, and overdue rent.
2. Switch to **Tenant view** for Amara Mwangi in Acacia Heights, Unit B-04. December rent is KES 35,000. Two payments total KES 18,000, leaving KES 17,000. Pay another KES 10,000 to leave KES 7,000, then download the simulated receipt.
3. Switch back to **Landlord view**. Confirm that the ledger and collections update. Open **Reconciliation** to confirm a pending transaction, allocate an unmatched bank transfer, or mark a confirmed payment as settled.
4. Open **Units** to see studios and one-, two-, and three-bedroom units. Assign a fictional tenant to an available unit, optionally generate prorated first-month rent, or set an installment agreement from an existing lease.
5. Switch to **Heritage Homes** to see a separate portfolio. Use **Settings** to change defaults, view the activity record, or restore the sample workspaces.

## Demo boundaries

Payments, settlement, reminders, and subscription plans are simulated. The sample tenant view is a role preview. It has no real sign-in or server-side permissions. A contribution link for a seeded lease opens with sample data on another device. Changes and newly created leases are available in the browser where they were created.

For production, the workflows can be implemented in a Vue frontend with a Laravel API. Laravel would own organization isolation, authorization, recurring billing, payment-provider confirmations, the ledger, and settlement reconciliation.
