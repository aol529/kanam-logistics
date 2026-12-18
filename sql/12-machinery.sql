-- Run once after 06-roads. Existing staff policies and audit triggers remain in force.
begin;
alter table public.road_costs
 add column if not exists machine_code text not null default '' check (length(machine_code)<=64),
 add column if not exists machine_kind text not null default 'other' check (machine_kind in ('fuel','maintenance','other')),
 add column if not exists machine_hours numeric not null default 0 check (machine_hours between 0 and 24),
 add column if not exists machine_litres numeric not null default 0 check (machine_litres between 0 and 1000000000),
 add column if not exists machine_receipts numeric not null default 0 check (machine_receipts between 0 and 1000000000000);
notify pgrst, 'reload schema';
commit;
