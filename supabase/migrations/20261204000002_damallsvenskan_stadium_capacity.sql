update public.clubs
set stadium = 'Bravida Arena', capacity = 6500
where id = 'HIS';

update public.clubs
set stadium = 'Hammarby IP', capacity = 3700,
    data = data || '{"alternateStadiums":["3Arena (30,000 capacity)"]}'::jsonb
where id = 'HAM';

update public.clubs
set stadium = 'Malmö Stadion', capacity = 26500,
    data = data || '{"alternateStadiums":["Eleda Stadion (22,500 capacity)"]}'::jsonb
where id = 'MAL';

update public.clubs
set display_name = 'Stockholm', city = 'Stockholm',
    stadium = 'Skytteholms IP', capacity = 5200
where id = 'SOL';

update public.clubs
set stadium = 'Kristianstads Fotbollsarena', capacity = 3080,
    data = data || '{"secondaryStadiums":["Vilans IP"]}'::jsonb
where id = 'KRI';

update public.clubs
set stadium = 'Vittsjö IP', capacity = 3000
where id = 'VIT';

update public.clubs
set stadium = 'Grimsta IP', capacity = 5000
where id = 'BRO';

update public.clubs
set stadium = 'Stockholm Olympic Stadium', capacity = 14417
where id = 'DJU';

update public.clubs
set stadium = 'Tunavallen', capacity = 7800
where id = 'ESK';

update public.clubs
set stadium = 'LF Arena', capacity = 6500
where id = 'PIT';

update public.clubs
set stadium = 'PlatinumCars Arena', capacity = 17234
where id = 'NOR';

update public.clubs
set stadium = 'Malmö IP', capacity = 5700
where id = 'ROS';

update public.clubs
set stadium = 'Borås Arena', capacity = 14500,
    data = data || '{"stadiumCapacityLabel":"14,500–16,284 capacity"}'::jsonb
where id = 'BRS';

update public.clubs
set stadium = 'Valhalla IP', capacity = 4000,
    data = data || '{"alternateStadiums":["Gamla Ullevi (18,416 capacity)"]}'::jsonb
where id = 'GOT';
