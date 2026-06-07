import json
import os
import re
import sqlite3
from contextlib import contextmanager
from pathlib import Path

from data.database import Laptops


BASE_DIR = Path(__file__).resolve().parent
DB_PATH = Path(os.getenv("GEARPILOT_DB_PATH", BASE_DIR / "gearpilot.sqlite3"))


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


@contextmanager
def db_connection():
    connection = get_connection()
    try:
        yield connection
        connection.commit()
    finally:
        connection.close()


def normalize_text(value):
    value = value or ""
    value = value.lower()
    value = re.sub(r"[^a-z0-9]+", " ", value)
    return re.sub(r"\s+", " ", value).strip()


def product_key(product):
    parts = [
        product.get("brand"),
        product.get("model"),
        product.get("ram"),
        product.get("storage"),
        product.get("screen_size"),
        product.get("processor"),
        product.get("gpu"),
        product.get("operating_system"),
    ]
    return normalize_text(" ".join(str(part) for part in parts if part is not None))


def create_schema():
    with db_connection() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                model TEXT,
                brand TEXT,
                category TEXT,
                processor TEXT,
                gpu TEXT,
                ram INTEGER,
                storage INTEGER,
                storage_type TEXT,
                screen_size REAL,
                operating_system TEXT,
                normalized_key TEXT UNIQUE,
                use_case_json TEXT,
                strengths_json TEXT,
                weaknesses_json TEXT,
                image TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS listings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id INTEGER NULL,
                retailer TEXT,
                country TEXT,
                title TEXT,
                price REAL,
                currency TEXT,
                url TEXT,
                affiliate_url TEXT,
                availability TEXT,
                needs_review INTEGER NOT NULL DEFAULT 1,
                last_updated TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
            );

            CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
            CREATE INDEX IF NOT EXISTS idx_products_specs
                ON products(category, operating_system, ram, storage, screen_size);
            CREATE INDEX IF NOT EXISTS idx_listings_product_clean
                ON listings(product_id, needs_review);
            CREATE INDEX IF NOT EXISTS idx_listings_review
                ON listings(needs_review, product_id);
            CREATE UNIQUE INDEX IF NOT EXISTS idx_listings_unique_url
                ON listings(retailer, country, url)
                WHERE url IS NOT NULL;
            """
        )


def seed_sample_laptops():
    create_schema()

    with db_connection() as connection:
        for laptop in Laptops:
            normalized_key = product_key(laptop)

            connection.execute(
                """
                INSERT INTO products (
                    model, brand, category, processor, gpu, ram, storage,
                    storage_type, screen_size, operating_system, normalized_key,
                    use_case_json, strengths_json, weaknesses_json, image
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(normalized_key) DO UPDATE SET
                    model = excluded.model,
                    brand = excluded.brand,
                    category = excluded.category,
                    processor = excluded.processor,
                    gpu = excluded.gpu,
                    ram = excluded.ram,
                    storage = excluded.storage,
                    storage_type = excluded.storage_type,
                    screen_size = excluded.screen_size,
                    operating_system = excluded.operating_system,
                    use_case_json = excluded.use_case_json,
                    strengths_json = excluded.strengths_json,
                    weaknesses_json = excluded.weaknesses_json,
                    image = excluded.image,
                    updated_at = CURRENT_TIMESTAMP
                """,
                (
                    laptop.get("model"),
                    laptop.get("brand"),
                    laptop.get("category", "laptop"),
                    laptop.get("processor"),
                    laptop.get("gpu"),
                    laptop.get("ram"),
                    laptop.get("storage"),
                    laptop.get("storage_type", "SSD"),
                    laptop.get("screen_size"),
                    laptop.get("operating_system"),
                    normalized_key,
                    json.dumps(laptop.get("use_case", [])),
                    json.dumps(laptop.get("strengths", [])),
                    json.dumps(laptop.get("weaknesses", [])),
                    laptop.get("image", ""),
                ),
            )

            product_id = connection.execute(
                "SELECT id FROM products WHERE normalized_key = ?",
                (normalized_key,),
            ).fetchone()["id"]

            seed_url = f"seed://laptops/{normalized_key}"
            existing_listing = connection.execute(
                """
                SELECT id
                FROM listings
                WHERE retailer = 'seed' AND country = 'CA' AND url = ?
                """,
                (seed_url,),
            ).fetchone()
            listing_values = (
                product_id,
                f"{laptop.get('brand')} {laptop.get('model')}",
                laptop.get("price"),
                laptop.get("currency", "CAD"),
                laptop.get("affiliate_url", ""),
                laptop.get("last_updated"),
            )

            if existing_listing:
                connection.execute(
                    """
                    UPDATE listings
                    SET
                        product_id = ?,
                        title = ?,
                        price = ?,
                        currency = ?,
                        affiliate_url = ?,
                        availability = 'available',
                        needs_review = 0,
                        last_updated = ?
                    WHERE id = ?
                    """,
                    (*listing_values, existing_listing["id"]),
                )
            else:
                connection.execute(
                    """
                    INSERT INTO listings (
                        product_id, retailer, country, title, price, currency, url,
                        affiliate_url, availability, needs_review, last_updated
                    )
                    VALUES (?, 'seed', 'CA', ?, ?, ?, ?, ?, 'available', 0, ?)
                    """,
                    (
                        product_id,
                        f"{laptop.get('brand')} {laptop.get('model')}",
                        laptop.get("price"),
                        laptop.get("currency", "CAD"),
                        seed_url,
                        laptop.get("affiliate_url", ""),
                        laptop.get("last_updated"),
                    ),
                )


def decode_json_list(value):
    if not value:
        return []

    try:
        decoded = json.loads(value)
    except json.JSONDecodeError:
        return []

    return decoded if isinstance(decoded, list) else []


def format_laptop(row):
    storage_type = row["storage_type"] or "SSD"

    return {
        "id": row["id"],
        "model": row["model"],
        "brand": row["brand"],
        "category": row["category"],
        "price": row["price"],
        "currency": row["currency"],
        "retailer": row["retailer"],
        "url": row["url"],
        "affiliate_url": row["affiliate_url"] or "",
        "availability": row["availability"],
        "operating_system": row["operating_system"],
        "screen_size": row["screen_size"],
        "screen_size_label": f"{row['screen_size']:g} inch" if row["screen_size"] else "",
        "ram": row["ram"],
        "ram_label": f"{row['ram']}GB" if row["ram"] else "",
        "storage": row["storage"],
        "storage_type": storage_type,
        "processor": row["processor"],
        "gpu": row["gpu"],
        "use_case": decode_json_list(row["use_case_json"]),
        "strengths": decode_json_list(row["strengths_json"]),
        "weaknesses": decode_json_list(row["weaknesses_json"]),
        "image": row["image"] or "",
        "last_updated": row["last_updated"],
    }


def get_laptop_rows():
    create_schema()

    with db_connection() as connection:
        rows = connection.execute(
            """
            SELECT
                p.id,
                p.model,
                p.brand,
                p.category,
                p.processor,
                p.gpu,
                p.ram,
                p.storage,
                p.storage_type,
                p.screen_size,
                p.operating_system,
                p.use_case_json,
                p.strengths_json,
                p.weaknesses_json,
                p.image,
                l.retailer,
                l.price,
                l.currency,
                l.url,
                l.affiliate_url,
                l.availability,
                l.last_updated
            FROM products p
            JOIN listings l ON l.product_id = p.id
            WHERE
                p.category = 'laptop'
                AND l.needs_review = 0
                AND l.product_id IS NOT NULL
                AND l.price IS NOT NULL
                AND l.id = (
                    SELECT l2.id
                    FROM listings l2
                    WHERE
                        l2.product_id = p.id
                        AND l2.needs_review = 0
                        AND l2.price IS NOT NULL
                    ORDER BY
                        CASE WHEN l2.currency = 'CAD' THEN 0 ELSE 1 END,
                        l2.price ASC,
                        l2.id ASC
                    LIMIT 1
                )
            ORDER BY p.brand, p.model
            """
        ).fetchall()

    return [format_laptop(row) for row in rows]


def product_exists(connection, product_id):
    if product_id is None:
        return False

    row = connection.execute(
        "SELECT id FROM products WHERE id = ?",
        (product_id,),
    ).fetchone()
    return row is not None


def parse_listing_specs(title):
    normalized = normalize_text(title)
    ram_match = re.search(r"\b(\d{1,3})\s*gb\s*(?:ram|memory)?\b", normalized)
    storage_matches = re.findall(r"\b(\d+)\s*(tb|gb)\b", normalized)
    screen_match = re.search(r"\b(\d{2}(?:\.\d)?)\s*(?:inch|in)\b", normalized)

    storage = None
    for amount_text, unit in storage_matches:
        amount = int(amount_text)
        storage_amount = amount * 1000 if unit == "tb" else amount

        if storage_amount >= 128:
            storage = storage_amount
            break

    return {
        "ram": int(ram_match.group(1)) if ram_match else None,
        "storage": storage,
        "screen_size": float(screen_match.group(1)) if screen_match else None,
    }


def model_tokens(model):
    model = re.sub(r"\b\d+\s*gb\s*/\s*\d+\s*(?:gb|tb)\b", " ", model, flags=re.IGNORECASE)
    normalized = normalize_text(model)
    return [token for token in normalized.split() if len(token) > 1]


def find_matching_product(connection, listing):
    title = listing.get("title") or ""
    normalized_title = normalize_text(title)
    specs = parse_listing_specs(title)

    products = connection.execute(
        """
        SELECT id, brand, model, ram, storage, screen_size
        FROM products
        WHERE category = 'laptop'
        """
    ).fetchall()

    matches = []

    for product in products:
        brand = normalize_text(product["brand"])
        if not brand or brand not in normalized_title:
            continue

        tokens = model_tokens(product["model"])
        if not tokens or not all(token in normalized_title for token in tokens):
            continue

        if specs["ram"] is not None and specs["ram"] != product["ram"]:
            continue
        if specs["storage"] is not None and specs["storage"] != product["storage"]:
            continue
        if specs["screen_size"] is not None and abs(specs["screen_size"] - product["screen_size"]) > 0.2:
            continue

        matches.append(product["id"])

    return matches[0] if len(matches) == 1 else None


def import_retailer_listing(listing):
    create_schema()

    with db_connection() as connection:
        product_id = listing.get("product_id")
        if not product_exists(connection, product_id):
            product_id = find_matching_product(connection, listing)

        needs_review = 0 if product_id else 1

        existing_listing = None
        if listing.get("url"):
            existing_listing = connection.execute(
                """
                SELECT id
                FROM listings
                WHERE retailer = ? AND country = ? AND url = ?
                """,
                (listing.get("retailer"), listing.get("country"), listing.get("url")),
            ).fetchone()

        listing_values = (
            product_id,
            listing.get("retailer"),
            listing.get("country"),
            listing.get("title"),
            listing.get("price"),
            listing.get("currency"),
            listing.get("url"),
            listing.get("affiliate_url", ""),
            listing.get("availability"),
            needs_review,
            listing.get("last_updated"),
        )

        if existing_listing:
            listing_id = existing_listing["id"]
            connection.execute(
                """
                UPDATE listings
                SET
                    product_id = ?,
                    retailer = ?,
                    country = ?,
                    title = ?,
                    price = ?,
                    currency = ?,
                    url = ?,
                    affiliate_url = ?,
                    availability = ?,
                    needs_review = ?,
                    last_updated = ?
                WHERE id = ?
                """,
                (*listing_values, listing_id),
            )
        else:
            cursor = connection.execute(
                """
                INSERT INTO listings (
                    product_id, retailer, country, title, price, currency, url,
                    affiliate_url, availability, needs_review, last_updated
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                listing_values,
            )
            listing_id = cursor.lastrowid

        row = connection.execute(
            "SELECT * FROM listings WHERE id = ?",
            (listing_id,),
        ).fetchone()

    return dict(row)


def get_review_listings():
    create_schema()

    with db_connection() as connection:
        rows = connection.execute(
            """
            SELECT *
            FROM listings
            WHERE needs_review = 1 OR product_id IS NULL
            ORDER BY created_at DESC, id DESC
            """
        ).fetchall()

    return [dict(row) for row in rows]
