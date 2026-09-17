# Expand and rename expense subcategories

## What will change

- Add “General” at the bottom of every expense category’s subcategory list: Accommodation, Food, Transport, Bills, Education, Personal, Entertainment, Emergency, and Splurge.
- Rename Personal → “Haircut” to “Haircut/Beard” everywhere it is displayed and selected.
- Keep Quick Add unchanged; it will continue saving expenses as “General.”

## Existing data

- Add matching default “General” subcategory records for all nine categories so normal, past-date, per-day, and edit forms save a valid database link.
- Rename the existing Personal “Haircut” database record in place, preserving its ID and all linked expenses.
- Update transaction descriptions already saved as Personal → “Haircut” so those expenses immediately display “Haircut/Beard.”
- Use conflict-safe database changes so existing records are not duplicated.

## Verification

- Confirm every category dropdown ends with “General,” without changing the order of existing options.
- Confirm Personal shows “Haircut/Beard” instead of “Haircut.”
- Confirm new General expenses persist with their subcategory link and existing Haircut expenses remain present under the new label.
- Run focused validation and verify the Expenses page behavior.
