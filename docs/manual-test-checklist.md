# Manual regression checklist

Use this checklist in a real browser after serving the project over HTTP. The
automated Node tests do not replace these interaction and visual checks.

## Setup

- [ ] First visit opens the business setup screen.
- [ ] Each business type can be selected.
- [ ] Changing type loads that type's catalogue.
- [ ] Business name and contact can be edited and persist after reload.
- [ ] Item names, selling prices and costs can be edited.
- [ ] Items can be added and removed.
- [ ] The layout remains usable at a narrow mobile viewport.

## Quote builder

- [ ] Next opens the quote builder.
- [ ] Client name can be entered.
- [ ] Quantity can be changed by typing and by the plus/minus controls.
- [ ] Zero quantity removes the item from the calculation.
- [ ] Custom items can be added with a selling price and cost.
- [ ] Extras increase the customer total but do not increase gross profit.
- [ ] Discounts reduce the total and cannot make it negative.
- [ ] Deposit percentage and amount are correct.
- [ ] Profit target suggests a price without changing the quote until applied.
- [ ] Budget feedback distinguishes affordability from a loss-making price.
- [ ] Browser reload does not corrupt saved business settings.

## Quote output

- [ ] Preview shows the correct business, client, items, totals and validity date.
- [ ] WhatsApp opens a prefilled message with the correct quote.
- [ ] Copy quote reports success or a clear failure.
- [ ] PDF downloads and opens as a valid PDF on desktop and mobile.
- [ ] Saving creates a quote in the saved list.

## Saved quotes

- [ ] Won total includes Accepted and Paid quotes only.
- [ ] Quoted total includes all saved quotes.
- [ ] Win rate uses Accepted and Paid as wins.
- [ ] Status can be changed and survives reload.
- [ ] Follow-up message includes the correct client, amount and business.
- [ ] Delete requires a second confirmation tap.
- [ ] Make another quote returns to the builder with a fresh draft.

## Compatibility and safety

- [ ] Existing `quote2` localStorage data loads without being erased.
- [ ] Storage-disabled/private browsing mode does not crash the app.
- [ ] No browser console errors occur during the full workflow.
- [ ] Keyboard navigation and visible focus are usable.
- [ ] Reduced-motion preference is respected.


## PWA and offline behaviour

- [ ] Serve over HTTPS or localhost and confirm the service worker installs without console errors.
- [ ] Confirm the browser offers installation and the installed app opens in standalone mode where supported.
- [ ] Load Quick Quote once online, then enable airplane mode and reload the app.
- [ ] Confirm the app shell, styles and JavaScript load offline.
- [ ] Confirm the header changes to Offline and back to Online when connectivity changes.
- [ ] Create/edit a quote offline, reload, and confirm localStorage data remains available.
- [ ] Confirm WhatsApp sharing and Google Fonts are unavailable or degrade gracefully offline.
- [ ] Update the app version and confirm the old service-worker cache is replaced.
- [ ] Test install prompt, icon rendering and offline launch on current Android Chrome and iOS Safari.


## Customer management

- [ ] Add a customer with name, phone, email, address and notes; reload and confirm it persists.
- [ ] Search customers by name, phone, email and address.
- [ ] Edit a customer and confirm the same record is updated rather than duplicated.
- [ ] Delete a customer and confirm saved quote snapshots remain available.
- [ ] Create a quote from a customer card and confirm the customer is preselected.
- [ ] Create a quote by typing a new customer name and confirm a customer record is created on save.
- [ ] Select an existing customer in the quote name field and confirm the saved quote links to that customer.
- [ ] Confirm customer history shows quote count, total quoted and paid total.
- [ ] Edit an existing quote and confirm its customer link is preserved.
- [ ] Confirm customer records and quote data remain browser-local and are not synced to another device.


## Payment tracking and follow-ups

- [ ] Record a partial payment and confirm the outstanding balance decreases correctly.
- [ ] Record multiple payments and confirm the payment history shows each amount, date and method.
- [ ] Reject zero, negative and over-balance payments.
- [ ] Record the final balance and confirm the quote changes to Paid.
- [ ] Mark a quote Paid manually and confirm the full remaining balance is recorded as a manual payment.
- [ ] Set a payment due date and confirm an unpaid quote becomes overdue after that date.
- [ ] Confirm a fully paid quote is not shown as overdue.
- [ ] Confirm dashboard received, outstanding and overdue totals update after payment changes.
- [ ] Confirm a WhatsApp payment reminder is offered only when a customer phone number is available and the balance is outstanding.
- [ ] Edit a saved quote and confirm its payment history and due date are preserved.
- [ ] Confirm payment data persists after reload and remains local to the browser/device.


## Expenses, reports and data portability

- [ ] Record an expense with description, amount, date and category; confirm it persists after reload.
- [ ] Reject empty descriptions, non-positive amounts and impossible calendar dates.
- [ ] Confirm deleting an expense requires confirmation and updates the report.
- [ ] Change the report month and confirm payment receipts and expenses are grouped by transaction date.
- [ ] Confirm cash difference equals payments received in the selected month minus expenses in that month.
- [ ] Confirm outstanding quote balances are shown separately and are not included in monthly cash difference.
- [ ] Download the JSON backup and confirm it contains the business profile, catalogue, quotes, customers, payments and expenses.
- [ ] Restore a valid backup and confirm the confirmation warning appears before replacing local data.
- [ ] Try a malformed or unsupported backup and confirm current data remains unchanged.
- [ ] Cancel the restore confirmation and confirm current data remains unchanged.
- [ ] Export each CSV and confirm the file opens with the expected columns and records in a spreadsheet.
- [ ] Confirm CSV text containing quotes, commas and spreadsheet formula prefixes is safely escaped.
- [ ] Confirm backup files are stored securely because they may contain personal customer and EFT information.


## Milestone 1 data-safety regression checks

- [ ] Start with malformed existing `quote2` data and confirm the app warns that it was left untouched.
- [ ] Confirm the app does not overwrite malformed existing data after editing a field.
- [ ] Simulate `localStorage.setItem` throwing `QuotaExceededError` and confirm the visible warning explains that changes are not saved.
- [ ] Simulate browser storage being unavailable and confirm the app does not claim changes were saved.
- [ ] Restore a backup containing malformed nested quote, payment, customer, expense or catalogue records and confirm it is rejected before current data is changed.
- [ ] Try a backup larger than 10 MB and confirm it is rejected before parsing.
- [ ] Restore a valid backup and confirm all current data is replaced only after explicit confirmation and a successful local save.
- [ ] Confirm failed restore leaves the previous in-memory and persisted business data unchanged.
