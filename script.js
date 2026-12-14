// Small Business Invoice Generator
// Pure money/total helpers are separated from the DOM code for testability.

'use strict';

var STORAGE_KEY = 'invoice-generator-draft';

/** Format an amount as Bangladeshi taka with two decimals, e.g. ৳1,250.50. */
function formatBDT(amount) {
  return '৳' + amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

/**
 * Compute invoice totals.
 * items: [{ description, quantity, unitPrice }]
 * Returns { lineAmounts, subtotal, discountAmount, vatAmount, grandTotal }.
 * Discount is applied first; VAT is charged on the discounted amount.
 */
function computeTotals(items, discountPercent, vatPercent) {
  var lineAmounts = items.map(function (item) {
    return item.quantity * item.unitPrice;
  });
  var subtotal = lineAmounts.reduce(function (sum, n) { return sum + n; }, 0);
  var discountAmount = subtotal * (discountPercent / 100);
  var taxable = subtotal - discountAmount;
  var vatAmount = taxable * (vatPercent / 100);
  return {
    lineAmounts: lineAmounts,
    subtotal: subtotal,
    discountAmount: discountAmount,
    vatAmount: vatAmount,
    grandTotal: taxable + vatAmount
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { formatBDT: formatBDT, computeTotals: computeTotals };
}

// ---------------------------------------------------------------------------
// Browser UI wiring (skipped under Node)
// ---------------------------------------------------------------------------
if (typeof document !== 'undefined') {
  (function () {
    var els = {
      businessName: document.getElementById('businessName'),
      customerName: document.getElementById('customerName'),
      invoiceNo: document.getElementById('invoiceNo'),
      invoiceDate: document.getElementById('invoiceDate'),
      discountPercent: document.getElementById('discountPercent'),
      vatPercent: document.getElementById('vatPercent'),
      notes: document.getElementById('notes'),
      itemsContainer: document.getElementById('itemsContainer'),
      errorBox: document.getElementById('errorBox'),
      saveStatus: document.getElementById('saveStatus')
    };

    function createItemRow(item) {
      item = item || { description: '', quantity: 1, unitPrice: '' };
      var row = document.createElement('div');
      row.className = 'item-row';

      var desc = document.createElement('input');
      desc.type = 'text';
      desc.className = 'item-desc';
      desc.placeholder = 'Item or service description';
      desc.value = item.description;
      desc.setAttribute('aria-label', 'Item description');

      var qty = document.createElement('input');
      qty.type = 'number';
      qty.className = 'item-qty';
      qty.min = '0';
      qty.step = 'any';
      qty.value = item.quantity;
      qty.setAttribute('aria-label', 'Quantity');

      var price = document.createElement('input');
      price.type = 'number';
      price.className = 'item-price';
      price.min = '0';
      price.step = 'any';
      price.placeholder = '0.00';
      price.value = item.unitPrice;
      price.setAttribute('aria-label', 'Unit price in taka');

      var amount = document.createElement('span');
      amount.className = 'item-amount';
      amount.textContent = formatBDT(0);

      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'btn btn-remove';
      remove.textContent = '✕';
      remove.setAttribute('aria-label', 'Remove item');
      remove.addEventListener('click', function () {
        row.remove();
        if (!els.itemsContainer.children.length) {
          els.itemsContainer.appendChild(createItemRow());
        }
        update();
      });

      [desc, qty, price, amount, remove].forEach(function (node) {
        row.appendChild(node);
      });
      return row;
    }

    function readState() {
      var items = [];
      var rows = els.itemsContainer.querySelectorAll('.item-row');
      rows.forEach(function (row) {
        items.push({
          description: row.querySelector('.item-desc').value.trim(),
          quantity: parseFloat(row.querySelector('.item-qty').value) || 0,
          unitPrice: parseFloat(row.querySelector('.item-price').value) || 0
        });
      });
      return {
        businessName: els.businessName.value.trim(),
        customerName: els.customerName.value.trim(),
        invoiceNo: els.invoiceNo.value.trim(),
        invoiceDate: els.invoiceDate.value,
        discountPercent: parseFloat(els.discountPercent.value) || 0,
        vatPercent: parseFloat(els.vatPercent.value) || 0,
        notes: els.notes.value.trim(),
        items: items
      };
    }

    function validate(state) {
      if (state.discountPercent < 0 || state.discountPercent > 100) {
        return 'Discount must be between 0% and 100%.';
      }
      if (state.vatPercent < 0 || state.vatPercent > 100) {
        return 'VAT must be between 0% and 100%.';
      }
      for (var i = 0; i < state.items.length; i++) {
        if (state.items[i].quantity < 0 || state.items[i].unitPrice < 0) {
          return 'Quantity and unit price cannot be negative.';
        }
      }
      return null;
    }

    function setText(id, text) { document.getElementById(id).textContent = text; }

    function render(state, totals) {
      setText('pvBusiness', state.businessName || 'Your business name');
      setText('pvCustomer', state.customerName || 'Customer name');
      setText('pvInvoiceNo', state.invoiceNo || '—');
      setText('pvDate', state.invoiceDate || '—');

      var tbody = document.getElementById('pvItems');
      tbody.innerHTML = '';
      var visibleItems = state.items.filter(function (item) {
        return item.description || item.unitPrice > 0;
      });
      if (!visibleItems.length) {
        var tr = document.createElement('tr');
        var td = document.createElement('td');
        td.colSpan = 4;
        td.className = 'empty-row';
        td.textContent = 'No items yet — add items above.';
        tr.appendChild(td);
        tbody.appendChild(tr);
      } else {
        state.items.forEach(function (item, i) {
          if (!item.description && !(item.unitPrice > 0)) return;
          var tr = document.createElement('tr');
          var cells = [
            item.description || '—',
            String(item.quantity),
            formatBDT(item.unitPrice),
            formatBDT(totals.lineAmounts[i])
          ];
          cells.forEach(function (text, j) {
            var td = document.createElement('td');
            if (j > 0) td.className = 'num';
            td.textContent = text;
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        });
      }

      // Keep the per-row amount in the editor in sync.
      var rows = els.itemsContainer.querySelectorAll('.item-row');
      rows.forEach(function (row, i) {
        row.querySelector('.item-amount').textContent =
          formatBDT(totals.lineAmounts[i] || 0);
      });

      setText('pvSubtotal', formatBDT(totals.subtotal));
      setText('pvDiscountLabel', 'Discount (' + state.discountPercent + '%)');
      setText('pvDiscount', '−' + formatBDT(totals.discountAmount));
      document.getElementById('pvDiscountRow').style.display =
        totals.discountAmount > 0 ? '' : 'none';
      setText('pvVatLabel', 'VAT (' + state.vatPercent + '%)');
      setText('pvVat', formatBDT(totals.vatAmount));
      document.getElementById('pvVatRow').style.display =
        totals.vatAmount > 0 ? '' : 'none';
      setText('pvGrandTotal', formatBDT(totals.grandTotal));

      var notesEl = document.getElementById('pvNotes');
      notesEl.textContent = state.notes;
      notesEl.hidden = !state.notes;
    }

    function saveDraft(state) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        els.saveStatus.textContent = 'Draft saved in this browser.';
      } catch (e) {
        els.saveStatus.textContent = '';
      }
    }

    function update() {
      var state = readState();
      var error = validate(state);
      if (error) {
        els.errorBox.textContent = error;
        els.errorBox.hidden = false;
        return;
      }
      els.errorBox.hidden = true;
      render(state, computeTotals(state.items, state.discountPercent, state.vatPercent));
      saveDraft(state);
    }

    function applyState(state) {
      els.businessName.value = state.businessName || '';
      els.customerName.value = state.customerName || '';
      els.invoiceNo.value = state.invoiceNo || '';
      els.invoiceDate.value = state.invoiceDate || '';
      els.discountPercent.value = state.discountPercent || 0;
      els.vatPercent.value = state.vatPercent || 0;
      els.notes.value = state.notes || '';
      els.itemsContainer.innerHTML = '';
      var items = state.items && state.items.length ? state.items : [null];
      items.forEach(function (item) {
        els.itemsContainer.appendChild(createItemRow(item || undefined));
      });
    }

    function resetForm() {
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
      applyState({
        invoiceDate: new Date().toISOString().slice(0, 10),
        discountPercent: 0,
        vatPercent: 0,
        items: []
      });
      els.saveStatus.textContent = '';
      update();
      els.saveStatus.textContent = '';
    }

    // Initialise: restore a saved draft if there is one.
    var restored = null;
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) restored = JSON.parse(raw);
    } catch (e) { restored = null; }

    if (restored) {
      applyState(restored);
    } else {
      applyState({
        invoiceDate: new Date().toISOString().slice(0, 10),
        items: []
      });
    }
    update();

    document.querySelector('.editor').addEventListener('input', update);
    document.getElementById('addItemBtn').addEventListener('click', function () {
      els.itemsContainer.appendChild(createItemRow());
      update();
    });
    document.getElementById('printBtn').addEventListener('click', function () {
      window.print();
    });
    document.getElementById('clearBtn').addEventListener('click', resetForm);
  })();
}
