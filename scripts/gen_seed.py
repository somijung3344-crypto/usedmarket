"""데모용 시드 데이터 생성: 상품, 거래 이력(시세), 판매자, 이미지(그림)."""
import json, math, random, datetime as dt, os
from PIL import Image, ImageDraw, ImageFilter

random.seed(42)
NOW = dt.datetime(2026, 12, 11, 11, 0)
OUT = "public/seed"
os.makedirs(OUT, exist_ok=True)
os.makedirs("data", exist_ok=True)

# id, 이름, 카테고리, 그림종류, 기준가(상태 '거의 새것'), 연 감가 비율, 키워드
MODELS = [
 ("iphone13", "아이폰 13", "디지털/가전", "phone", 550000, 0.10, ["아이폰13", "아이폰 13", "iphone 13", "iphone13"]),
 ("iphone14pro", "아이폰 14 프로", "디지털/가전", "phone", 950000, 0.12, ["아이폰14프로", "아이폰 14 프로", "14 pro", "14프로"]),
 ("galaxys23", "갤럭시 S23", "디지털/가전", "phone", 620000, 0.14, ["갤럭시s23", "갤럭시 s23", "s23", "galaxy s23"]),
 ("ipadair4", "아이패드 에어 4", "디지털/가전", "tablet", 480000, 0.08, ["아이패드 에어", "아이패드에어", "ipad air"]),
 ("macbookm1", "맥북 에어 M1", "디지털/가전", "laptop", 820000, 0.09, ["맥북", "맥북에어", "macbook", "m1"]),
 ("airpodspro2", "에어팟 프로 2", "디지털/가전", "earbuds", 190000, 0.08, ["에어팟", "airpods", "에어팟프로"]),
 ("switch", "닌텐도 스위치", "디지털/가전", "console", 230000, 0.04, ["닌텐도", "스위치", "switch"]),
 ("xm4", "소니 WH-1000XM4", "디지털/가전", "headphones", 170000, 0.10, ["xm4", "wh-1000", "소니 헤드폰", "소니헤드폰"]),
 ("applewatchse", "애플워치 SE", "디지털/가전", "watch", 160000, 0.09, ["애플워치", "apple watch"]),
 ("a6000", "소니 알파 A6000", "디지털/가전", "camera", 400000, 0.03, ["a6000", "알파6000", "소니 카메라", "미러리스"]),
 ("ikeadesk", "이케아 책상", "가구/인테리어", "desk", 60000, 0.05, ["이케아 책상", "책상", "데스크"]),
 ("sidiz", "시디즈 T50 의자", "가구/인테리어", "chair", 190000, 0.05, ["시디즈", "t50", "사무용 의자", "의자"]),
 ("sofa3", "3인용 패브릭 소파", "가구/인테리어", "sofa", 150000, 0.06, ["소파", "3인용", "패브릭"]),
 ("northfacepadding", "노스페이스 눕시 패딩", "의류", "jacket", 170000, 0.05, ["노스페이스", "눕시", "패딩"]),
 ("airforce1", "나이키 에어포스 1", "잡화", "sneaker", 75000, 0.04, ["에어포스", "나이키", "airforce", "운동화"]),
 ("roadbike", "로드 자전거", "스포츠/레저", "bicycle", 280000, 0.05, ["로드자전거", "로드 자전거", "자전거"]),
 ("harrypotter", "해리포터 전집", "도서/취미", "book", 55000, 0.02, ["해리포터", "전집"]),
 ("jansport", "잔스포츠 백팩", "잡화", "backpack", 30000, 0.03, ["잔스포츠", "jansport", "백팩"]),
]
COND = {"new": 1.08, "like_new": 1.0, "used": 0.86, "worn": 0.70}
COND_LABEL = {"new": "미개봉/새상품", "like_new": "거의 새것", "used": "사용감 있음", "worn": "많이 사용함"}
REGIONS = ["서울 강남구", "서울 마포구", "서울 송파구", "경기 성남시", "경기 수원시", "인천 연수구", "부산 해운대구", "대구 수성구", "대구 북구", "대전 유성구"]
COLORS = {
 "phone": [(30,30,35),(220,220,225),(70,110,200),(180,60,70),(120,90,170)],
 "tablet": [(190,200,215),(60,60,70),(230,190,190),(150,190,160)],
 "laptop": [(200,200,205),(60,60,65),(215,185,160)],
 "earbuds": [(245,245,245),(235,235,240)],
 "console": [(225,60,70),(60,160,225)],
 "headphones": [(30,30,35),(215,205,190)],
 "watch": [(40,40,45),(230,220,210),(70,110,170)],
 "camera": [(40,40,45),(190,190,195)],
 "desk": [(205,165,120),(245,245,245),(60,60,60)],
 "chair": [(40,40,45),(70,100,160),(190,60,60)],
 "sofa": [(150,150,160),(100,130,110),(200,170,140)],
 "jacket": [(30,30,35),(200,60,60),(70,90,150),(220,200,160)],
 "sneaker": [(245,245,245),(30,30,30)],
 "bicycle": [(30,30,35),(210,60,60),(50,110,180)],
 "book": [(120,40,50),(40,80,120),(60,110,70)],
 "backpack": [(30,30,35),(200,60,60),(60,90,150),(90,120,80)],
}

def shade(c, f): return tuple(max(0, min(255, int(v*f))) for v in c)

def draw_item(kind, col):
    S = 360
    bgc = random.choice([(244,240,235),(235,240,246),(240,246,238),(247,238,240),(240,240,240)])
    img = Image.new("RGB", (S, S), bgc)
    d = ImageDraw.Draw(img)
    cx, cy = S//2, S//2
    dark = shade(col, 0.6); light = shade(col, 1.25)
    if kind == "phone":
        d.rounded_rectangle((cx-62, cy-120, cx+62, cy+120), 22, fill=col, outline=dark, width=4)
        d.rounded_rectangle((cx-54, cy-108, cx+54, cy+108), 14, fill=(20,25,40) if sum(col)<400 else (30,40,70))
        d.rounded_rectangle((cx-18, cy-106, cx+18, cy-96), 5, fill=col)
        d.ellipse((cx-60+14, cy-120+14, cx-60+40, cy-120+40), fill=dark)
    elif kind == "tablet":
        d.rounded_rectangle((cx-130, cy-92, cx+130, cy+92), 18, fill=col, outline=dark, width=4)
        d.rectangle((cx-116, cy-80, cx+116, cy+80), fill=(25,35,60))
        d.ellipse((cx+120, cy-4, cx+128, cy+4), fill=dark)
    elif kind == "laptop":
        d.polygon([(cx-110, cy-95), (cx+110, cy-95), (cx+120, cy+50), (cx-120, cy+50)], fill=col, outline=dark)
        d.rectangle((cx-98, cy-82, cx+98, cy+38), fill=(25,35,60))
        d.polygon([(cx-140, cy+50), (cx+140, cy+50), (cx+150, cy+72), (cx-150, cy+72)], fill=light, outline=dark)
        d.rectangle((cx-22, cy+54, cx+22, cy+60), fill=dark)
    elif kind == "earbuds":
        d.rounded_rectangle((cx-70, cy-20, cx+70, cy+90), 30, fill=col, outline=(170,170,175), width=4)
        d.line((cx-70, cy+20, cx+70, cy+20), fill=(190,190,195), width=3)
        for sx in (-40, 40):
            d.ellipse((cx+sx-18, cy-100, cx+sx+18, cy-52), fill=col, outline=(170,170,175), width=3)
            d.rectangle((cx+sx-5, cy-56, cx+sx+5, cy-22), fill=col, outline=(170,170,175))
    elif kind == "console":
        d.rounded_rectangle((cx-70, cy-60, cx+70, cy+60), 10, fill=(20,25,35))
        d.rounded_rectangle((cx-160, cy-64, cx-70, cy+64), 18, fill=col)
        d.rounded_rectangle((cx+70, cy-64, cx+160, cy+64), 18, fill=(60,160,225) if col[0] > 150 else (225,60,70))
        d.ellipse((cx-135, cy-30, cx-95, cy+10), fill=(35,35,40)); d.ellipse((cx+95, cy+10, cx+135, cy+50), fill=(35,35,40))
    elif kind == "headphones":
        d.arc((cx-100, cy-120, cx+100, cy+80), 180, 360, fill=col, width=18)
        for sx in (-100, 100):
            d.rounded_rectangle((cx+sx-32, cy-30, cx+sx+32, cy+70), 22, fill=col, outline=dark, width=3)
            d.ellipse((cx+sx-18, cy-5, cx+sx+18, cy+45), fill=dark)
    elif kind == "watch":
        d.rounded_rectangle((cx-34, cy-150, cx+34, cy+150), 14, fill=shade(col,0.9) if sum(col)<500 else (200,190,180))
        d.rounded_rectangle((cx-62, cy-72, cx+62, cy+72), 28, fill=col, outline=dark, width=4)
        d.rounded_rectangle((cx-50, cy-60, cx+50, cy+60), 20, fill=(15,20,30))
        d.line((cx, cy, cx, cy-30), fill=(240,240,240), width=4); d.line((cx, cy, cx+24, cy+8), fill=(240,240,240), width=4)
    elif kind == "camera":
        d.rounded_rectangle((cx-120, cy-60, cx+120, cy+60), 12, fill=col, outline=dark, width=3)
        d.rectangle((cx-110, cy-80, cx-40, cy-60), fill=dark)
        d.ellipse((cx-52, cy-52, cx+52, cy+52), fill=(30,30,35), outline=(150,150,155), width=6)
        d.ellipse((cx-28, cy-28, cx+28, cy+28), fill=(40,60,100))
        d.rectangle((cx+60, cy-74, cx+100, cy-60), fill=light)
    elif kind == "desk":
        d.rectangle((cx-150, cy-50, cx+150, cy-30), fill=col, outline=dark)
        for sx in (-136, 126):
            d.rectangle((cx+sx, cy-30, cx+sx+10, cy+110), fill=dark)
        d.rectangle((cx-126, cy-30, cx-20, cy+30), fill=shade(col,0.9), outline=dark)
    elif kind == "chair":
        d.rounded_rectangle((cx-50, cy-130, cx+50, cy-10), 16, fill=col, outline=dark, width=3)
        d.rounded_rectangle((cx-62, cy-4, cx+62, cy+22), 10, fill=col, outline=dark, width=3)
        d.rectangle((cx-6, cy+22, cx+6, cy+80), fill=(90,90,95))
        for ang in (-40, -15, 15, 40):
            d.line((cx, cy+80, cx+ang*2, cy+108), fill=(90,90,95), width=6)
    elif kind == "sofa":
        d.rounded_rectangle((cx-140, cy-70, cx+140, cy+10), 28, fill=light, outline=dark, width=3)
        d.rounded_rectangle((cx-160, cy-20, cx-110, cy+70), 18, fill=col, outline=dark, width=3)
        d.rounded_rectangle((cx+110, cy-20, cx+160, cy+70), 18, fill=col, outline=dark, width=3)
        d.rounded_rectangle((cx-118, cy-10, cx+118, cy+60), 14, fill=col, outline=dark, width=3)
        for sx in (-110, 110): d.rectangle((cx+sx-6, cy+70, cx+sx+6, cy+90), fill=(70,50,40))
    elif kind == "jacket":
        d.polygon([(cx-60, cy-110), (cx-20, cy-124), (cx+20, cy-124), (cx+60, cy-110), (cx+120, cy-40), (cx+100, cy+30), (cx+70, cy+10), (cx+70, cy+120), (cx-70, cy+120), (cx-70, cy+10), (cx-100, cy+30), (cx-120, cy-40)], fill=col, outline=dark)
        d.line((cx, cy-120, cx, cy+120), fill=light, width=4)
        for y in (-60, -10, 40, 90): d.line((cx-70, cy+y, cx+70, cy+y), fill=dark, width=2)
    elif kind == "sneaker":
        d.polygon([(cx-140, cy+20), (cx-130, cy-60), (cx-60, cy-70), (cx-20, cy-20), (cx+60, cy-5), (cx+140, cy+25), (cx+140, cy+60), (cx-140, cy+60)], fill=col, outline=(120,120,120))
        d.rectangle((cx-142, cy+48, cx+142, cy+70), fill=(235,235,235) if sum(col)<400 else (200,200,200), outline=(120,120,120))
        d.arc((cx-40, cy-30, cx+40, cy+40), 200, 340, fill=(40,40,40), width=8)
    elif kind == "bicycle":
        for sx in (-90, 90): d.ellipse((cx+sx-62, cy+10-62, cx+sx+62, cy+10+62), outline=(40,40,40), width=8)
        d.line((cx-90, cy+10, cx-10, cy-60, cx+60, cy-60), fill=col, width=7); d.line((cx-10, cy-60, cx+10, cy+10, cx-90, cy+10), fill=col, width=7)
        d.line((cx+60, cy-60, cx+90, cy+10), fill=col, width=7); d.line((cx+56, cy-80, cx+84, cy-80), fill=(40,40,40), width=7)
        d.line((cx-20, cy-72, cx-0, cy-72), fill=(40,40,40), width=9)
    elif kind == "book":
        for i, y in enumerate(range(-90, 80, 36)):
            c = shade(col, 0.8 + 0.12 * (i % 3))
            d.rectangle((cx-110 + (i % 2) * 10, cy+y, cx+110 - (i % 3) * 8, cy+y+30), fill=c, outline=dark)
            d.rectangle((cx-100 + (i % 2) * 10, cy+y+8, cx-60, cy+y+16), fill=(230,210,150))
    elif kind == "backpack":
        d.rounded_rectangle((cx-85, cy-100, cx+85, cy+110), 40, fill=col, outline=dark, width=3)
        d.rounded_rectangle((cx-60, cy+10, cx+60, cy+90), 18, fill=shade(col, 1.15), outline=dark, width=3)
        d.arc((cx-38, cy-136, cx+38, cy-64), 180, 360, fill=dark, width=8)
        d.line((cx-60, cy+10, cx+60, cy+10), fill=dark, width=3)
    img = img.rotate(random.uniform(-6, 6), fillcolor=bgc, resample=Image.BICUBIC)
    return img.filter(ImageFilter.GaussianBlur(0.4))

NICK = ["다온맘","중고왕","민지네","서울토끼","하늘별","반짝이","따뜻한곰","초록숲","바람길","모카빵","눈송이","고양이집사","푸른바다","작은별","도토리","새벽감성","햄찌","두리안","오렌지","보리차"]
sellers = []
for i, n in enumerate(NICK):
    sellers.append({"id": f"s{i}", "nickname": n, "joined_days_ago": random.randint(60, 900), "listings_today": random.choice([0,0,0,1,1,2]), "trust": random.randint(36, 49)/10})
sellers += [
 {"id": "x1", "nickname": "qwe_8821", "joined_days_ago": 1, "listings_today": 9, "trust": 0},
 {"id": "x2", "nickname": "gogo_deal", "joined_days_ago": 3, "listings_today": 6, "trust": 0},
 {"id": "x3", "nickname": "newseller77", "joined_days_ago": 2, "listings_today": 7, "trust": 0},
]
sellers.append({"id": "me", "nickname": "나(데모 계정)", "joined_days_ago": 400, "listings_today": 0, "trust": 4.5})

NORMAL_DESC = [
 "{cond}입니다. 사용 기간은 {m}개월이고 잔흠집 거의 없어요. 직거래 선호하고 택배는 상의 가능합니다.",
 "이사 때문에 정리합니다. {cond} 상태이고 구성품 모두 있습니다. 직접 보시고 구매하셔도 됩니다.",
 "{m}개월 사용했어요. 기능 이상 없고 {cond}입니다. 네고는 조금 가능해요. 편하게 채팅 주세요.",
 "선물 받았는데 잘 안 써서 내놓습니다. {cond}이고 박스 있어요. 안전결제로 거래 가능합니다.",
]
SCAM_DESC = [
 "급하게 해외 나가서 싸게 팝니다. 택배만 가능하고 카톡 id: deal{n} 으로 연락주세요. 선입금 먼저 부탁드립니다.",
 "정품 100% 보장. 직거래 불가, 계좌로 먼저 입금해 주시면 바로 택배 보내드립니다. 오픈채팅 문의.",
 "군대 가기 전 급처합니다. 문자로 010-{n}-{n2} 연락 주세요. 입금 확인 후 발송합니다. 안전결제 말고 계좌이체만 됩니다.",
]

products = []
transactions = []
pid = 0
def add_img(kind, col, name):
    draw_item(kind, col).save(f"{OUT}/{name}.png", optimize=True)

for mid, name, cat, kind, base, drift, kws in MODELS:
    # 시세 이력: 최근 180일 거래 완료
    n_tx = random.randint(18, 34)
    for _ in range(n_tx):
        days = int(abs(random.gauss(0, 70))) % 180
        cond = random.choices(list(COND), [0.1, 0.38, 0.4, 0.12])[0]
        # 과거일수록 약간 더 비쌌다 (감가)
        trend = 1 + drift * (days / 365)
        price = base * COND[cond] * trend * random.uniform(0.92, 1.08)
        transactions.append({"model_id": mid, "price": int(round(price, -3)), "condition": cond,
                             "sold_at": (NOW - dt.timedelta(days=days, hours=random.randint(0, 20))).strftime("%Y-%m-%d")})
    # 현재 판매 중인 상품
    for _ in range(random.randint(3, 5)):
        pid += 1
        cond = random.choices(list(COND), [0.1, 0.38, 0.4, 0.12])[0]
        price = int(round(base * COND[cond] * random.uniform(0.9, 1.12), -3))
        seller = random.choice(sellers[:20])
        months = random.randint(2, 30)
        col = random.choice(COLORS[kind])
        iid = f"p{pid}"
        add_img(kind, col, iid)
        suffix = random.choice(["", "", " 팝니다", " 판매합니다", " 급처"])
        products.append({
            "id": iid, "model_id": mid, "title": f"{name}{suffix}", "category": cat, "price": price,
            "condition": cond, "region": random.choice(REGIONS), "status": random.choices(["available", "reserved"], [0.88, 0.12])[0],
            "description": random.choice(NORMAL_DESC).format(cond=COND_LABEL[cond], m=months),
            "created_at": (NOW - dt.timedelta(days=random.randint(0, 25), hours=random.randint(0, 20))).strftime("%Y-%m-%dT%H:%M:00"),
            "seller_id": seller["id"], "images": [f"/seed/{iid}.png"],
        })

# 의심 게시글 (시세보다 지나치게 싸고, 외부 연락·선입금 유도)
for (mid, factor, sid) in [("iphone14pro", 0.42, "x1"), ("macbookm1", 0.45, "x1"), ("switch", 0.5, "x2"), ("airpodspro2", 0.38, "x3"), ("a6000", 0.5, "x2"), ("ipadair4", 0.46, "x3")]:
    m = next(x for x in MODELS if x[0] == mid)
    pid += 1
    iid = f"p{pid}"
    col = random.choice(COLORS[m[3]])
    add_img(m[3], col, iid)
    products.append({
        "id": iid, "model_id": mid, "title": f"{m[1]} 미개봉 정품 급처", "category": m[2],
        "price": int(round(m[4] * factor, -3)), "condition": "new", "region": random.choice(REGIONS), "status": "available",
        "description": random.choice(SCAM_DESC).format(n=random.randint(1000, 9999), n2=random.randint(1000, 9999)),
        "created_at": (NOW - dt.timedelta(hours=random.randint(1, 30))).strftime("%Y-%m-%dT%H:%M:00"),
        "seller_id": sid, "images": [f"/seed/{iid}.png"],
    })

# 판매자별 과거 판매 완료 내역 (판매자 정보 화면용). 기존 데이터가 바뀌지 않도록 별도 난수를 씁니다.
hist_rng = random.Random(2026)
sold_history = []
for s in sellers[:20]:
    for k in range(hist_rng.randint(2, 7)):
        m = hist_rng.choice(MODELS)
        cond = hist_rng.choices(list(COND), [0.1, 0.38, 0.4, 0.12])[0]
        days = hist_rng.randint(7, 300)
        sold_history.append({
            "id": f"h_{s['id']}_{k}", "seller_id": s["id"], "model_id": m[0], "title": m[1], "category": m[2],
            "price": int(round(m[4] * COND[cond] * hist_rng.uniform(0.88, 1.08), -3)), "condition": cond,
            "sold_at": (NOW - dt.timedelta(days=days)).strftime("%Y-%m-%d"),
        })
sold_history.sort(key=lambda h: h["sold_at"], reverse=True)

products.sort(key=lambda p: p["created_at"], reverse=True)
models = [{"id": m[0], "name": m[1], "category": m[2], "keywords": m[6], "base": m[4]} for m in MODELS]
json.dump({"models": models, "sellers": sellers, "products": products, "transactions": transactions, "sold_history": sold_history,
           "blacklist": {"accounts": ["110-123-456789", "3333-01-1234567"], "phones": ["010-9999-0000"], "keywords_ids": ["deal"]}},
          open("data/seed.json", "w"), ensure_ascii=False, indent=1)
print(len(products), "products,", len(transactions), "transactions")
