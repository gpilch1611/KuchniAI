-- Ensure authenticated clients can use planner/shopping tables (RLS still enforces ownership).
GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.meal_plans,
  public.meal_plan_entries,
  public.meal_plan_history,
  public.shopping_lists,
  public.shopping_list_items,
  public.pantry_items
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.meal_plans,
  public.meal_plan_entries,
  public.meal_plan_history,
  public.shopping_lists,
  public.shopping_list_items,
  public.pantry_items
TO service_role;
