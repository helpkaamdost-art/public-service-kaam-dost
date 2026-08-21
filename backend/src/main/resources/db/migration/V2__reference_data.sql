-- =============================================================================
-- Reference data: cities, localities and the service catalogue.
--
-- This is NOT demo data. These rows are part of the application's definition —
-- a category slug appears in URLs and in the frontend tool registry, so it has
-- to be identical in every environment. Demo providers live in DemoDataSeeder,
-- behind a profile flag, precisely because they are not real.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Launch city: Bhubaneswar, with Cuttack as the adjacent second market.
-- -----------------------------------------------------------------------------

INSERT INTO cities (name, slug, state, centre, active) VALUES
    ('Bhubaneswar', 'bhubaneswar', 'Odisha',
     ST_SetSRID(ST_MakePoint(85.8245, 20.2961), 4326)::geography, TRUE),
    ('Cuttack', 'cuttack', 'Odisha',
     ST_SetSRID(ST_MakePoint(85.8830, 20.4625), 4326)::geography, TRUE);

-- NOTE ON COORDINATE ORDER: ST_MakePoint takes (longitude, latitude).
-- Reversing them silently places Bhubaneswar in the Indian Ocean off Somalia,
-- and every distance query still "works". This is the single most common
-- PostGIS bug; the integration tests assert a known distance to catch it.

INSERT INTO localities (city_id, name, slug, centre)
SELECT c.id, v.name, v.slug, ST_SetSRID(ST_MakePoint(v.lon, v.lat), 4326)::geography
FROM cities c
JOIN (VALUES
    ('bhubaneswar', 'Saheed Nagar',        'saheed-nagar',        85.8430, 20.2870),
    ('bhubaneswar', 'Jaydev Vihar',        'jaydev-vihar',        85.8180, 20.2960),
    ('bhubaneswar', 'Patia',               'patia',               85.8190, 20.3540),
    ('bhubaneswar', 'Chandrasekharpur',    'chandrasekharpur',    85.8180, 20.3220),
    ('bhubaneswar', 'Sailashree Vihar',    'sailashree-vihar',    85.8140, 20.3320),
    ('bhubaneswar', 'Khandagiri',          'khandagiri',          85.7770, 20.2560),
    ('bhubaneswar', 'Nayapalli',           'nayapalli',           85.8080, 20.2870),
    ('bhubaneswar', 'Rasulgarh',           'rasulgarh',           85.8680, 20.2940),
    ('bhubaneswar', 'Bomikhal',            'bomikhal',            85.8620, 20.2830),
    ('bhubaneswar', 'Old Town',            'old-town',            85.8360, 20.2400),
    ('bhubaneswar', 'Master Canteen',      'master-canteen',      85.8420, 20.2700),
    ('bhubaneswar', 'Kalinga Nagar',       'kalinga-nagar',       85.8050, 20.3410),
    ('cuttack',     'Badambadi',           'badambadi',           85.8720, 20.4770),
    ('cuttack',     'Buxi Bazaar',         'buxi-bazaar',         85.8780, 20.4670),
    ('cuttack',     'College Square',      'college-square',      85.8830, 20.4740),
    ('cuttack',     'Link Road',           'link-road',           85.8890, 20.4610)
) AS v(city_slug, name, slug, lon, lat) ON c.slug = v.city_slug;

-- -----------------------------------------------------------------------------
-- Service catalogue
--
-- Five categories go live. `loan-agent` and `property-dealer` are seeded
-- inactive so the EMI and land-converter tool pages have a real category to
-- link to and can honestly say "not in your area yet" rather than 404.
-- -----------------------------------------------------------------------------

INSERT INTO service_categories (name, slug, icon, description, display_order, active) VALUES
    ('Electrician', 'electrician', 'zap',
     'Wiring, switchboards, fan and light installation, inverter and MCB work.', 1, TRUE),

    ('Plumber', 'plumber', 'droplet',
     'Leak repair, tap and mixer fitting, bathroom fittings, motor and tank work.', 2, TRUE),

    ('AC & Appliance Repair', 'ac-appliance-repair', 'wind',
     'AC servicing and gas refill, refrigerator, washing machine and geyser repair.', 3, TRUE),

    ('Home Tutor', 'home-tutor', 'book-open',
     'Home and online tuition from primary school to competitive exam coaching.', 4, TRUE),

    ('Cyber Cafe & Printing', 'cyber-cafe-printing', 'printer',
     'Online form filling, document printing, xerox, lamination and scanning.', 5, TRUE),

    ('Loan Agent / DSA', 'loan-agent', 'banknote',
     'Home, personal and vehicle loan assistance and documentation.', 6, FALSE),

    ('Property Dealer & Surveyor', 'property-dealer', 'map',
     'Plot and flat brokerage, land measurement and record verification.', 7, FALSE);
