-- Persist shopping checkbox state by aggregated item key (name__unit).
-- UI uses dynamic keys that are not equal to shopping_list_items.item_key (recipe id / idx),
-- so checked flags must be stored separately.
ALTER TABLE shopping_lists
  ADD COLUMN IF NOT EXISTS checked_map JSONB NOT NULL DEFAULT '{}'::jsonb;
