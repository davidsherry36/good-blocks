update mega_stones
set title = 'AFS book',
    aim = 'A book we made about Mom — 3-month holiday gift',
    status = 'sealed',
    sealed_at = coalesce(sealed_at, now()),
    stone_id = 'read',
    horizon = '3 months'
where seed_key = 'holiday-gift-mom';
