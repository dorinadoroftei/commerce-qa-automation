# Test cases

All cases use the local fixture and synthetic products. Amounts in the API are integer cents. Browser tests start from a fresh session.

| ID | Steps | Expected result |
|---|---|---|
| DQ-01 | Audit the raw catalog with an equivalent mixed-case SKU | Four valid unique SKUs. First valid occurrence retained. Duplicate reported on row 3. |
| DQ-02 | Audit missing names, negative prices and null rows | Issues list contains invalid fields and the input row numbers. |
| DQ-03 | Audit invalid then valid rows with the same normalized SKU | The valid row is admitted and zero stock is permitted. |
| API-01 | Fetch catalog pages 1 and 2 | Two successful JSON responses. Five cards total, correct field types, continuation on page 1 only. |
| API-02 | Quote two mugs and one pen. Then request an empty quote. | Three units and 2948 cents. Empty quote has zero units and cents. |
| API-03 | Quote invalid, missing, duplicate and overstock selections | Bounded 400, 404 and 409 responses with matching machine-readable codes. |
| API-04 | Send invalid media type and JSON. Read missing and invalid-page routes. | Structured 415, 400 and 404 outcomes. |
| API-05 | Send a JSON body over the demo limit | Structured 413 response. |
| CS-01 | Load page 2. Extract all purchasable product cards. | Five raw cards resolve to three unique in-stock SKUs. |
| CS-02 | Add a mug, increase its quantity, add a pen and remove the pen | Count and subtotal update at every step without reload. |
| CS-03 | Open the review URL and confirm the session | Catalog is hidden before the gate and loads after it. Manual mode waits for a person and Enter. |
| CS-04 | Induce a controlled diagnostic mismatch | A screenshot file is written and has a PNG signature. |
| JAVA-01 | Open the catalog, load page 2 and normalize cards | Four distinct SKUs appear and the out-of-stock button is disabled. |
| JAVA-02 | Add one pen and remove it with the decrease action | Cart moves from one item and $3.50 to an empty cart with $0.00. |
| PW-01 | Load the delayed page and inspect cards | Four normalized SKUs across five cards. Out-of-stock action is unavailable. |
| PW-02 | Put two totes in the cart, then try adding a third | A stock alert appears and the count and subtotal stay at 2 and $37.50. |
| PW-03 | Confirm a synthetic review session | Catalog heading is initially hidden and the catalog becomes actionable after confirmation. |
