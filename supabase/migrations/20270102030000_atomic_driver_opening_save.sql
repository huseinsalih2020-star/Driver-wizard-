-- Atomic opening balances save.
-- Security: invoker rights + existing table grants and RLS remain authoritative.
-- No production database changes are performed by this migration until explicitly applied.
create or replace function public.app_save_driver_opening(
  p_driver text,
  p_direct numeric,
  p_from_sand numeric,
  p_from_stone numeric,
  p_from_other numeric,
  p_expenses jsonb
)
returns void
language plpgsql
security invoker
set search_path = pg_catalog, public, private
as $function$
declare
  v_expense jsonb;
  v_item text;
  v_amount numeric;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if private.team_role() not in ('owner', 'editor') then
    raise exception 'Only owner or editor may update opening balances' using errcode = '42501';
  end if;

  if nullif(btrim(p_driver), '') is null
     or p_direct is null or p_from_sand is null
     or p_from_stone is null or p_from_other is null
     or p_direct < 0 or p_from_sand < 0
     or p_from_stone < 0 or p_from_other < 0
     or p_direct::text in ('NaN','Infinity','-Infinity')
     or p_from_sand::text in ('NaN','Infinity','-Infinity')
     or p_from_stone::text in ('NaN','Infinity','-Infinity')
     or p_from_other::text in ('NaN','Infinity','-Infinity') then
    raise exception 'Invalid opening balance values' using errcode = '22023';
  end if;

  if jsonb_typeof(coalesce(p_expenses, 'null'::jsonb)) <> 'array' then
    raise exception 'Expenses must be a JSON array' using errcode = '22023';
  end if;

  if not exists (select 1 from public.drivers d where d.name = p_driver) then
    raise exception 'Unknown driver' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_expenses) as x(value)
    group by value->>'item'
    having count(*) > 1
  ) then
    raise exception 'Duplicate expense item' using errcode = '22023';
  end if;

  insert into public.driver_openings(driver, direct, from_sand, from_stone, from_other)
  values (p_driver, p_direct, p_from_sand, p_from_stone, p_from_other)
  on conflict (driver) do update
    set direct = excluded.direct,
        from_sand = excluded.from_sand,
        from_stone = excluded.from_stone,
        from_other = excluded.from_other;

  for v_expense in select value from jsonb_array_elements(p_expenses)
  loop
    v_item := nullif(btrim(v_expense->>'item'), '');
    begin
      v_amount := (v_expense->>'amount')::numeric;
    exception when others then
      raise exception 'Invalid opening expense amount' using errcode = '22023';
    end;

    if v_item is null or v_amount is null or v_amount < 0
       or v_amount::text in ('NaN','Infinity','-Infinity')
       or not exists (select 1 from public.expense_items i where i.name = v_item) then
      raise exception 'Invalid opening expense item or amount' using errcode = '22023';
    end if;

    insert into public.opening_expenses(driver, item, amount)
    values (p_driver, v_item, v_amount)
    on conflict (driver, item) do update set amount = excluded.amount;
  end loop;
end;
$function$;

revoke all on function public.app_save_driver_opening(text,numeric,numeric,numeric,numeric,jsonb) from public, anon;
grant execute on function public.app_save_driver_opening(text,numeric,numeric,numeric,numeric,jsonb) to authenticated;
