def make_image_path(brand, model):
    slug = f"{brand}-{model}".lower()
    slug = slug.replace(" ", "-").replace("/", "-").replace("(", "").replace(")", "")
    return f"/images/{slug}.jpg"


base_laptops = [
    {
        "model": "IdeaPad Slim 5",
        "brand": "Lenovo",
        "price": 749,
        "operating_system": "Windows",
        "screen_size": 14,
        "processor": "Ryzen 7",
        "gpu": "Integrated",
        "use_case": ["school", "programming", "general use"],
        "strengths": ["portable", "good battery", "good value"],
        "weaknesses": ["not for heavy gaming"]
    },
    {
        "model": "MacBook Air M2",
        "brand": "Apple",
        "price": 1099,
        "operating_system": "macOS",
        "screen_size": 13,
        "processor": "Apple M2",
        "gpu": "Integrated",
        "use_case": ["school", "programming", "business", "portable use"],
        "strengths": ["excellent battery", "lightweight", "premium build"],
        "weaknesses": ["more expensive", "limited gaming support"]
    },
    {
        "model": "Vivobook 15",
        "brand": "ASUS",
        "price": 599,
        "operating_system": "Windows",
        "screen_size": 15.6,
        "processor": "Intel Core i5",
        "gpu": "Integrated",
        "use_case": ["school", "general use", "budget programming"],
        "strengths": ["affordable", "large screen", "good storage options"],
        "weaknesses": ["average battery", "less premium build"]
    },
    {
        "model": "Pavilion 15",
        "brand": "HP",
        "price": 649,
        "operating_system": "Windows",
        "screen_size": 15.6,
        "processor": "AMD Ryzen 5",
        "gpu": "Integrated",
        "use_case": ["school", "office", "programming", "general use"],
        "strengths": ["balanced specs", "good everyday laptop", "fair price"],
        "weaknesses": ["not ideal for serious gaming"]
    },
    {
        "model": "Nitro V 15",
        "brand": "Acer",
        "price": 949,
        "operating_system": "Windows",
        "screen_size": 15.6,
        "processor": "Intel Core i5",
        "gpu": "RTX 4050",
        "use_case": ["gaming", "school", "programming", "content creation"],
        "strengths": ["dedicated GPU", "good gaming performance", "strong value"],
        "weaknesses": ["heavier", "weaker battery"]
    },
    {
        "model": "Inspiron 14",
        "brand": "Dell",
        "price": 699,
        "operating_system": "Windows",
        "screen_size": 14,
        "processor": "Intel Core i5",
        "gpu": "Integrated",
        "use_case": ["school", "business", "general use"],
        "strengths": ["portable", "simple design", "reliable for everyday use"],
        "weaknesses": ["not a gaming laptop"]
    },
    {
        "model": "ThinkPad E14",
        "brand": "Lenovo",
        "price": 849,
        "operating_system": "Windows",
        "screen_size": 14,
        "processor": "Ryzen 5",
        "gpu": "Integrated",
        "use_case": ["business", "programming", "school", "office"],
        "strengths": ["great keyboard", "durable design", "good for productivity"],
        "weaknesses": ["plain design", "not ideal for gaming"]
    },
    {
        "model": "Zenbook 14",
        "brand": "ASUS",
        "price": 1099,
        "operating_system": "Windows",
        "screen_size": 14,
        "processor": "Intel Core Ultra 5",
        "gpu": "Integrated",
        "use_case": ["school", "business", "programming", "portable use"],
        "strengths": ["lightweight", "premium build", "good display"],
        "weaknesses": ["limited gaming performance"]
    },
    {
        "model": "Envy x360 14",
        "brand": "HP",
        "price": 1049,
        "operating_system": "Windows",
        "screen_size": 14,
        "processor": "Ryzen 7",
        "gpu": "Integrated",
        "use_case": ["school", "business", "content creation", "general use"],
        "strengths": ["convertible design", "touchscreen", "good everyday performance"],
        "weaknesses": ["not for heavy gaming"]
    },
    {
        "model": "Aspire 5",
        "brand": "Acer",
        "price": 599,
        "operating_system": "Windows",
        "screen_size": 15.6,
        "processor": "Ryzen 5",
        "gpu": "Integrated",
        "use_case": ["school", "general use", "budget programming"],
        "strengths": ["affordable", "practical", "good for basic work"],
        "weaknesses": ["average screen", "basic build"]
    },
    {
        "model": "XPS 13",
        "brand": "Dell",
        "price": 1499,
        "operating_system": "Windows",
        "screen_size": 13.4,
        "processor": "Intel Core Ultra 7",
        "gpu": "Integrated",
        "use_case": ["business", "programming", "portable use", "premium setup"],
        "strengths": ["premium design", "very portable", "strong display"],
        "weaknesses": ["expensive", "limited ports"]
    },
    {
        "model": "MacBook Air M3",
        "brand": "Apple",
        "price": 1299,
        "operating_system": "macOS",
        "screen_size": 13.6,
        "processor": "Apple M3",
        "gpu": "Integrated",
        "use_case": ["school", "programming", "business", "portable use"],
        "strengths": ["excellent battery", "fast for everyday work", "premium build"],
        "weaknesses": ["expensive upgrades", "limited gaming support"]
    },
    {
        "model": "MacBook Pro 14 M3",
        "brand": "Apple",
        "price": 1999,
        "operating_system": "macOS",
        "screen_size": 14.2,
        "processor": "Apple M3 Pro",
        "gpu": "Integrated",
        "use_case": ["programming", "content creation", "business", "premium setup"],
        "strengths": ["powerful", "excellent display", "great battery"],
        "weaknesses": ["very expensive"]
    },
    {
        "model": "Legion 5",
        "brand": "Lenovo",
        "price": 1499,
        "operating_system": "Windows",
        "screen_size": 16,
        "processor": "Ryzen 7",
        "gpu": "RTX 4060",
        "use_case": ["gaming", "programming", "content creation"],
        "strengths": ["strong gaming performance", "good cooling", "large screen"],
        "weaknesses": ["heavy", "shorter battery life"]
    },
    {
        "model": "TUF A15",
        "brand": "ASUS",
        "price": 1299,
        "operating_system": "Windows",
        "screen_size": 15.6,
        "processor": "Ryzen 7",
        "gpu": "RTX 4060",
        "use_case": ["gaming", "school", "programming", "content creation"],
        "strengths": ["durable", "good GPU", "strong value for gaming"],
        "weaknesses": ["chunky design", "average portability"]
    },
    {
        "model": "Katana 15",
        "brand": "MSI",
        "price": 1199,
        "operating_system": "Windows",
        "screen_size": 15.6,
        "processor": "Intel Core i7",
        "gpu": "RTX 4060",
        "use_case": ["gaming", "content creation", "programming"],
        "strengths": ["strong CPU", "dedicated GPU", "good for games"],
        "weaknesses": ["battery life is not a strength"]
    },
    {
        "model": "Swift Go 14",
        "brand": "Acer",
        "price": 899,
        "operating_system": "Windows",
        "screen_size": 14,
        "processor": "Intel Core Ultra 5",
        "gpu": "Integrated",
        "use_case": ["school", "business", "portable use", "programming"],
        "strengths": ["portable", "good display", "modern processor"],
        "weaknesses": ["not for heavy gaming"]
    },
    {
        "model": "Galaxy Book4",
        "brand": "Samsung",
        "price": 999,
        "operating_system": "Windows",
        "screen_size": 15.6,
        "processor": "Intel Core 5",
        "gpu": "Integrated",
        "use_case": ["school", "business", "general use"],
        "strengths": ["thin design", "good screen", "good for everyday work"],
        "weaknesses": ["limited gaming performance"]
    },
    {
        "model": "Surface Laptop 5",
        "brand": "Microsoft",
        "price": 1199,
        "operating_system": "Windows",
        "screen_size": 13.5,
        "processor": "Intel Core i5",
        "gpu": "Integrated",
        "use_case": ["school", "business", "portable use"],
        "strengths": ["premium feel", "touchscreen", "portable"],
        "weaknesses": ["expensive for specs"]
    },
    {
        "model": "Framework Laptop 13",
        "brand": "Framework",
        "price": 1299,
        "operating_system": "Windows",
        "screen_size": 13.5,
        "processor": "Intel Core Ultra 5",
        "gpu": "Integrated",
        "use_case": ["programming", "school", "business", "portable use"],
        "strengths": ["repairable", "upgradeable", "portable"],
        "weaknesses": ["can be expensive", "less common in stores"]
    },
    {
        "model": "Chromebook Plus 514",
        "brand": "Acer",
        "price": 499,
        "operating_system": "ChromeOS",
        "screen_size": 14,
        "processor": "Intel Core i3",
        "gpu": "Integrated",
        "use_case": ["school", "general use", "web browsing"],
        "strengths": ["cheap", "simple", "good battery"],
        "weaknesses": ["limited for Windows apps", "not ideal for heavy programming"]
    },
    {
        "model": "Chromebook Duet 5",
        "brand": "Lenovo",
        "price": 449,
        "operating_system": "ChromeOS",
        "screen_size": 13.3,
        "processor": "Snapdragon 7c",
        "gpu": "Integrated",
        "use_case": ["school", "web browsing", "portable use"],
        "strengths": ["very portable", "touchscreen", "simple to use"],
        "weaknesses": ["limited performance", "not good for gaming"]
    },
    {
        "model": "Chromebook Plus CX34",
        "brand": "ASUS",
        "price": 549,
        "operating_system": "ChromeOS",
        "screen_size": 14,
        "processor": "Intel Core i3",
        "gpu": "Integrated",
        "use_case": ["school", "general use", "web browsing"],
        "strengths": ["affordable", "simple", "good for cloud apps"],
        "weaknesses": ["limited offline software support"]
    },
    {
        "model": "Blade 14",
        "brand": "Razer",
        "price": 2499,
        "operating_system": "Windows",
        "screen_size": 14,
        "processor": "Ryzen 9",
        "gpu": "RTX 4070",
        "use_case": ["gaming", "content creation", "premium setup"],
        "strengths": ["premium build", "powerful GPU", "portable for gaming"],
        "weaknesses": ["very expensive", "can run hot"]
    },
    {
        "model": "ROG Zephyrus G14",
        "brand": "ASUS",
        "price": 1999,
        "operating_system": "Windows",
        "screen_size": 14,
        "processor": "Ryzen 9",
        "gpu": "RTX 4060",
        "use_case": ["gaming", "programming", "content creation", "portable use"],
        "strengths": ["powerful", "portable gaming laptop", "premium design"],
        "weaknesses": ["expensive", "battery depends on workload"]
    }
]


configs = [
    {
        "suffix": "8GB/256GB",
        "ram": 8,
        "storage": 256,
        "price_add": 0,
        "strength_extra": "lower cost",
        "weakness_extra": "less memory and storage"
    },
    {
        "suffix": "16GB/512GB",
        "ram": 16,
        "storage": 512,
        "price_add": 200,
        "strength_extra": "better multitasking",
        "weakness_extra": "costs more than base model"
    },
    {
        "suffix": "16GB/1TB",
        "ram": 16,
        "storage": 1000,
        "price_add": 350,
        "strength_extra": "large storage",
        "weakness_extra": "higher price"
    },
    {
        "suffix": "32GB/1TB",
        "ram": 32,
        "storage": 1000,
        "price_add": 600,
        "strength_extra": "excellent multitasking",
        "weakness_extra": "expensive configuration"
    }
]


Laptops = []

current_id = 1

for base in base_laptops:
    for config in configs:
        screen_label = f"{base['screen_size']:g} inch"
        full_model = f"{base['model']} {config['suffix']}"

        laptop = {
            "id": current_id,
            "model": full_model,
            "brand": base["brand"],
            "category": "laptop",
            "price": base["price"] + config["price_add"],
            "currency": "CAD",
            "operating_system": base["operating_system"],
            "screen_size": base["screen_size"],
            "screen_size_label": screen_label,
            "ram": config["ram"],
            "ram_label": f"{config['ram']}GB",
            "storage": config["storage"],
            "storage_type": "SSD",
            "processor": base["processor"],
            "gpu": base["gpu"],
            "use_case": base["use_case"],
            "strengths": base["strengths"] + [config["strength_extra"]],
            "weaknesses": base["weaknesses"] + [config["weakness_extra"]],
            "image": make_image_path(base["brand"], base["model"]),
            "affiliate_url": "",
            "last_updated": "2026-06-07"
        }

        Laptops.append(laptop)
        current_id += 1

Keyboards = [
    {
        "id": 1,
        "model": "K2 Version 2",
        "brand": "Keychron",
        "category": "keyboard",
        "price": 109,
        "currency": "CAD",
        "keyboard_type": "mechanical",
        "layout": "75%",
        "connection": "wireless",
        "switch_type": "brown",
        "rgb": True,
        "use_case": ["programming", "school", "office", "typing"],
        "strengths": ["compact layout", "good typing feel", "wireless"],
        "weaknesses": ["higher price", "may be tall without wrist rest"],
        "image": "/images/keychron-k2.jpg",
        "affiliate_url": "",
        "last_updated": "2026-05-28"
    },
    {
        "id": 2,
        "model": "MX Keys",
        "brand": "Logitech",
        "category": "keyboard",
        "price": 129,
        "currency": "CAD",
        "keyboard_type": "low-profile",
        "layout": "full-size",
        "connection": "wireless",
        "switch_type": "scissor",
        "rgb": False,
        "use_case": ["office", "school", "productivity", "typing"],
        "strengths": ["comfortable typing", "premium build", "great for productivity"],
        "weaknesses": ["not mechanical", "not ideal for gaming"],
        "image": "/images/logitech-mx-keys.jpg",
        "affiliate_url": "",
        "last_updated": "2026-05-28"
    },
    {
        "id": 3,
        "model": "K552 Kumara",
        "brand": "Redragon",
        "category": "keyboard",
        "price": 49,
        "currency": "CAD",
        "keyboard_type": "mechanical",
        "layout": "tenkeyless",
        "connection": "wired",
        "switch_type": "red",
        "rgb": True,
        "use_case": ["gaming", "budget", "school"],
        "strengths": ["cheap", "mechanical switches", "good starter keyboard"],
        "weaknesses": ["wired only", "louder than premium keyboards"],
        "image": "/images/redragon-k552.jpg",
        "affiliate_url": "",
        "last_updated": "2026-05-28"
    },
    {
        "id": 4,
        "model": "Apex 3",
        "brand": "SteelSeries",
        "category": "keyboard",
        "price": 69,
        "currency": "CAD",
        "keyboard_type": "membrane",
        "layout": "full-size",
        "connection": "wired",
        "switch_type": "membrane",
        "rgb": True,
        "use_case": ["gaming", "school", "general use"],
        "strengths": ["quiet", "affordable", "good gaming features"],
        "weaknesses": ["not mechanical", "larger size"],
        "image": "/images/steelseries-apex-3.jpg",
        "affiliate_url": "",
        "last_updated": "2026-05-28"
    },
    {
        "id": 5,
        "model": "BlackWidow V4",
        "brand": "Razer",
        "category": "keyboard",
        "price": 189,
        "currency": "CAD",
        "keyboard_type": "mechanical",
        "layout": "full-size",
        "connection": "wired",
        "switch_type": "green",
        "rgb": True,
        "use_case": ["gaming", "typing", "premium setup"],
        "strengths": ["premium gaming feel", "strong RGB", "good build quality"],
        "weaknesses": ["expensive", "clicky switches can be loud"],
        "image": "/images/razer-blackwidow-v4.jpg",
        "affiliate_url": "",
        "last_updated": "2026-05-28"
    }
]

Mice = [
    {
        "id": 1,
        "model": "G305 Lightspeed",
        "brand": "Logitech",
        "category": "mouse",
        "price": 59,
        "currency": "CAD",
        "connection": "wireless",
        "mouse_type": "gaming",
        "weight": "99g",
        "sensor": "HERO",
        "rgb": False,
        "hand_size": ["small", "medium"],
        "grip_style": ["claw", "finger", "palm"],
        "use_case": ["gaming", "school", "general use"],
        "strengths": ["wireless", "good value", "reliable sensor"],
        "weaknesses": ["uses battery", "not ultra-light"],
        "image": "/images/logitech-g305.jpg",
        "affiliate_url": "",
        "last_updated": "2026-05-28"
    },
    {
        "id": 2,
        "model": "MX Master 3S",
        "brand": "Logitech",
        "category": "mouse",
        "price": 129,
        "currency": "CAD",
        "connection": "wireless",
        "mouse_type": "productivity",
        "weight": "141g",
        "sensor": "Darkfield",
        "rgb": False,
        "hand_size": ["medium", "large"],
        "grip_style": ["palm"],
        "use_case": ["office", "programming", "school", "productivity"],
        "strengths": ["comfortable", "great scroll wheel", "excellent for productivity"],
        "weaknesses": ["expensive", "heavy for gaming"],
        "image": "/images/logitech-mx-master-3s.jpg",
        "affiliate_url": "",
        "last_updated": "2026-05-28"
    },
    {
        "id": 3,
        "model": "Viper Mini",
        "brand": "Razer",
        "category": "mouse",
        "price": 39,
        "currency": "CAD",
        "connection": "wired",
        "mouse_type": "gaming",
        "weight": "61g",
        "sensor": "Optical",
        "rgb": True,
        "hand_size": ["small", "medium"],
        "grip_style": ["claw", "finger"],
        "use_case": ["gaming", "budget", "fps"],
        "strengths": ["very light", "affordable", "good for FPS"],
        "weaknesses": ["wired only", "small shape"],
        "image": "/images/razer-viper-mini.jpg",
        "affiliate_url": "",
        "last_updated": "2026-05-28"
    },
    {
        "id": 4,
        "model": "DeathAdder V3",
        "brand": "Razer",
        "category": "mouse",
        "price": 89,
        "currency": "CAD",
        "connection": "wired",
        "mouse_type": "gaming",
        "weight": "59g",
        "sensor": "Focus Pro",
        "rgb": False,
        "hand_size": ["medium", "large"],
        "grip_style": ["palm", "claw"],
        "use_case": ["gaming", "fps", "competitive gaming"],
        "strengths": ["lightweight", "excellent shape", "strong sensor"],
        "weaknesses": ["wired only", "not ideal for small hands"],
        "image": "/images/razer-deathadder-v3.jpg",
        "affiliate_url": "",
        "last_updated": "2026-05-28"
    },
    {
        "id": 5,
        "model": "Model O Wireless",
        "brand": "Glorious",
        "category": "mouse",
        "price": 99,
        "currency": "CAD",
        "connection": "wireless",
        "mouse_type": "gaming",
        "weight": "69g",
        "sensor": "BAMF",
        "rgb": True,
        "hand_size": ["medium"],
        "grip_style": ["claw", "finger", "palm"],
        "use_case": ["gaming", "fps", "lightweight setup"],
        "strengths": ["lightweight", "wireless", "good RGB"],
        "weaknesses": ["higher price", "holes may not appeal to everyone"],
        "image": "/images/glorious-model-o-wireless.jpg",
        "affiliate_url": "",
        "last_updated": "2026-05-28"
    }
]
