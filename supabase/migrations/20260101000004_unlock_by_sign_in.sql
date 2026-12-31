-- Files unlock as soon as a visitor signs in. Watching is tracked but is not a condition, because
-- YouTube's developer policies forbid rewarding people for watching. 'milestone' stays available per toolkit.
alter table public.toolkits alter column unlock_rule set default 'signed_in';
update public.toolkits set unlock_rule = 'signed_in' where unlock_rule = 'milestone';
