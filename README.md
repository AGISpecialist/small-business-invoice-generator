# Small Business Invoice Generator

Create clean, print-ready invoices right in the browser — no sign-up, no
server, nothing uploaded. Made for small businesses that need a proper
invoice without accounting software.

## Features

- Business name, customer name, invoice number and date
- **Dynamic line items** — add or remove rows; each row has a description,
  quantity and unit price (BDT), with a live row amount
- **Discount % and VAT %** — discount is applied first, VAT is charged on
  the discounted amount
- Live subtotal, discount, VAT and grand total, formatted in ৳
  (e.g. ৳1,250.50)
- **Print-friendly invoice view** — the Print button prints only the
  invoice sheet (or saves it as PDF) using dedicated print CSS
- **Draft auto-save** — your in-progress invoice is saved to
  `localStorage` in your own browser and restored when you come back
- Clear/Reset button to start a fresh invoice
- No real business or personal data is prefilled — only neutral
  placeholders
- Responsive layout that works on a phone

## How totals are calculated

```
line amount   = quantity × unit price
subtotal      = sum of line amounts
discount      = subtotal × discount %
VAT           = (subtotal − discount) × VAT %
grand total   = subtotal − discount + VAT
```

## Tech stack

- HTML5, CSS3 (including `@media print` rules), vanilla JavaScript
- No frameworks, no build step, works offline as a local file

## How to run

Open `index.html` in any modern browser. Fill in the form, check the
preview, then click **Print / Save as PDF**.

## Project structure

```
small-business-invoice-generator/
├── index.html    # editor form + invoice preview
├── styles.css    # screen, responsive and print styles
└── script.js     # totals logic, dynamic rows, draft saving
```

## Status

Working tool. Possible future improvements: multiple saved drafts,
currency selection, and amount-in-words.

## Author

Mohammad Abu Jafar — [github.com/AGISpecialist](https://github.com/AGISpecialist)
