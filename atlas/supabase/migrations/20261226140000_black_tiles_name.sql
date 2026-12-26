-- Piano Tiles is called Black Tiles since 2026-12-26 (Ric; "Piano Tiles" is somebody's registered trademark), and lives
-- at /black-tiles/. Only what the account page shows and links to changes. The key and the settings table keep their
-- first names, because the lock and people's saved settings hang on them.

update public.site_pages set label = 'Black Tiles', path = 'black-tiles/' where key = 'piano-tiles';
