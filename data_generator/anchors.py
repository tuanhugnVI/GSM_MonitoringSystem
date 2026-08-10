# anchors.py

ANCHORS = [
    {"name": "Nội Bài", "lat": 21.2212, "lon": 105.8072, "sigma": 1.2, "weights": {"hub": 10.0}, "is_airport": True},
    {"name": "Ga Hà Nội", "lat": 21.0245, "lon": 105.8412, "sigma": 0.6, "weights": {"hub": 2.2}},
    {"name": "BX Mỹ Đình", "lat": 21.0284, "lon": 105.7783, "sigma": 0.7, "weights": {"hub": 3.0}},
    {"name": "BX Giáp Bát", "lat": 20.9840, "lon": 105.8410, "sigma": 0.6, "weights": {"hub": 2.4}},
    {"name": "BX Nước Ngầm", "lat": 20.9700, "lon": 105.8420, "sigma": 0.6, "weights": {"hub": 2.0}},
    {"name": "Hoàn Kiếm CBD", "lat": 21.0287, "lon": 105.8524, "sigma": 1.1, "weights": {"work": 5.0, "leisure": 4.5}},
    {"name": "Ba Đình", "lat": 21.0350, "lon": 105.8340, "sigma": 0.9, "weights": {"work": 3.2}},
    {"name": "Keangnam", "lat": 21.0175, "lon": 105.7840, "sigma": 0.6, "weights": {"work": 3.4, "leisure": 1.2}},
    {"name": "Cầu Giấy", "lat": 21.0330, "lon": 105.7980, "sigma": 0.9, "weights": {"work": 2.6, "home": 2.2}},
    {"name": "Times City", "lat": 20.9950, "lon": 105.8680, "sigma": 0.8, "weights": {"home": 4.2, "leisure": 2.0}},
    {"name": "Royal City", "lat": 21.0020, "lon": 105.8160, "sigma": 0.5, "weights": {"home": 2.8, "leisure": 2.2}},
    {"name": "Linh Đàm", "lat": 20.9640, "lon": 105.8280, "sigma": 0.9, "weights": {"home": 3.6}},
    {"name": "Hà Đông", "lat": 20.9710, "lon": 105.7780, "sigma": 1.3, "weights": {"home": 4.0, "work": 1.4}},
    {"name": "Mỹ Đình res", "lat": 21.0270, "lon": 105.7620, "sigma": 1.0, "weights": {"home": 3.2}},
    {"name": "Ocean Park", "lat": 20.9970, "lon": 105.9330, "sigma": 1.1, "weights": {"home": 3.0, "leisure": 1.2}},
    {"name": "Tây Hồ", "lat": 21.0680, "lon": 105.8220, "sigma": 0.7, "weights": {"home": 1.8, "leisure": 2.4}},
    {"name": "Cổ Nhuế", "lat": 21.0570, "lon": 105.7830, "sigma": 1.0, "weights": {"home": 2.6}},
    {"name": "ĐH Bách Khoa", "lat": 21.0050, "lon": 105.8430, "sigma": 0.5, "weights": {"edu": 3.0}},
    {"name": "ĐHQG Xuân Thuỷ", "lat": 21.0380, "lon": 105.7830, "sigma": 0.6, "weights": {"edu": 3.2}},
    {"name": "BV Bạch Mai", "lat": 20.9990, "lon": 105.8410, "sigma": 0.4, "weights": {"hub": 2.4}},
    {"name": "Phố cổ/Tạ Hiện", "lat": 21.0345, "lon": 105.8520, "sigma": 0.4, "weights": {"leisure": 4.0}},
    {"name": "Aeon Long Biên", "lat": 21.0290, "lon": 105.9010, "sigma": 0.6, "weights": {"leisure": 2.6}},
    {"name": "KCN Thăng Long", "lat": 21.1200, "lon": 105.8000, "sigma": 1.0, "weights": {"work": 3.4}},
    {"name": "KCN Sài Đồng", "lat": 21.0380, "lon": 105.9080, "sigma": 0.7, "weights": {"work": 1.8}},
]

CORRIDORS = [
    {"name": "Nguyễn Trãi–Hà Đông", "points": [(21.000,105.809),(20.980,105.793),(20.964,105.770)], "sigma": 0.55, "weights": {"work": 1.5, "home": 1.5}},
    {"name": "Giải Phóng–Ngọc Hồi", "points": [(21.000,105.842),(20.970,105.842),(20.935,105.848)], "sigma": 0.50, "weights": {"work": 1.4, "home": 1.4}},
    {"name": "Phạm Văn Đồng", "points": [(21.035,105.783),(21.062,105.786),(21.085,105.801)], "sigma": 0.50, "weights": {"work": 1.2, "home": 1.2}},
    {"name": "Cầu Giấy–HTMậu", "points": [(21.030,105.803),(21.038,105.780),(21.040,105.758)], "sigma": 0.45, "weights": {"work": 1.3, "home": 1.3}},
    {"name": "Đại lộ Thăng Long", "points": [(21.023,105.783),(21.010,105.740),(21.005,105.700)], "sigma": 0.60, "weights": {"work": 1.0, "home": 1.0}},
    {"name": "Vành đai 3", "points": [(21.045,105.775),(21.010,105.775),(20.985,105.800),(20.975,105.845),(20.990,105.880)], "sigma": 0.50, "weights": {"work": 1.1, "home": 1.1}},
]
