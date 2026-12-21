"""Exercise the hosted browser against a deterministic Supabase API stub."""

from copy import deepcopy
from pathlib import Path
from time import time

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://sok-test.example"
SHOP_A = "20000000-0000-0000-0000-000000000011"
SHOP_B = "20000000-0000-0000-0000-000000000012"
USER_ID = "20000000-0000-0000-0000-000000000001"
LOCAL_KEY = "sok_v12_modern_state_v1"


def ledger(name):
    return {
        "settings": {"shopName": name, "defaultPrice": 72, "theme": "light"},
        "carriers": [{"id": "C01", "name": "ناقل تجريبي"}],
        "farmers": [{"id": "F01", "name": "فلاح تجريبي"}],
        "customers": [], "ships": [], "trips": [], "invoices": [],
        "receipts": [], "settlements": [], "audit": [],
        "counters": {"tr": 1, "iv": 1, "rc": 1, "st": 1, "au": 1},
    }


def test_hosted(browser, width):
    shops = {SHOP_A: ledger("المحل الأول"), SHOP_B: ledger("المحل الثاني")}
    posts = []
    errors = []
    page = browser.new_page(viewport={"width": width, "height": 840})
    page.on("pageerror", lambda error: errors.append(str(error)))

    def serve(route):
        request = route.request
        path = request.url.removeprefix(ORIGIN).split("?")[0]
        if path == "/hosted.html":
            route.fulfill(path=ROOT / "hosted.html")
        elif path == "/auth/v1/token":
            route.fulfill(json={
                "access_token": "test-access-token",
                "refresh_token": "test-refresh-token",
                "expires_at": int(time()) + 3600,
                "expires_in": 3600,
                "user": {"id": USER_ID, "email": "sok@example.com"},
            })
        elif path == "/auth/v1/logout":
            route.fulfill(status=204)
        elif path == "/rest/v1/shops":
            route.fulfill(json=[{"id": key, "name": data["settings"]["shopName"]} for key, data in shops.items()])
        elif path == "/rest/v1/rpc/read_ledger":
            route.fulfill(json=deepcopy(shops[request.post_data_json["p_shop"]]))
        elif path == "/rest/v1/rpc/post_ledger":
            post = request.post_data_json
            posts.append(post)
            assert post["p_shop"] == SHOP_A and post["p_operation"] == "arrival"
            if len(posts) == 1:
                data = shops[SHOP_A]
                date = post["p_data"]["date"]
                data["trips"].append({"id": "TR-1", "date": date, "carrierId": "C01", "shipIds": ["SH-1"]})
                data["ships"].append({"id": "SH-1", "date": date, "tripId": "TR-1", "carrierId": "C01",
                                      "farmerId": "F01", "recv": 5, "sold": 0})
                route.fulfill(status=502, json={"message": "Response lost after commit"})
            else:
                route.fulfill(json="TR-1")
        else:
            route.abort()

    page.route("**/*", serve)
    page.goto(ORIGIN + "/hosted.html#trip")
    expect(page.locator("#tripForm")).to_have_count(0)
    page.locator("[name=email]").fill("sok@example.com")
    password = page.locator("[name=password]")
    password.fill("password-for-stub")
    page.get_by_role("button", name="إظهار كلمة المرور").click()
    expect(password).to_have_attribute("type", "text")
    page.get_by_role("button", name="إخفاء كلمة المرور").click()
    expect(password).to_have_attribute("type", "password")
    page.get_by_role("button", name="دخول", exact=True).click()
    expect(page.locator("#tripForm")).to_be_visible()
    expect(page.get_by_role("heading", name="وصول رحلة")).to_have_count(1)
    expect(page.locator(".shop-tools .exit-shop svg")).to_be_visible()
    if width < 900:
        expect(page.locator("#tabbar [data-go=shipments]")).to_have_attribute("aria-current","page")
    page.locator("[data-tf=bags]").fill("5")
    page.locator("#trSubmit").click()
    expect(page.get_by_role("alert")).to_contain_text("تعذّر تأكيد حفظ العملية")
    page.get_by_role("button", name="تأكيد العملية").click()
    expect(page.locator(".ship")).to_have_count(1)
    assert posts[0] == posts[1], "Retry must use the same shop, payload and request ID"
    assert page.evaluate("(key) => localStorage.getItem(key)", LOCAL_KEY) is None

    page.go_back()
    expect(page.locator("#tripForm")).to_be_visible()
    page.go_forward()
    expect(page.locator(".ship")).to_have_count(1)

    page.locator(".toolbar select").first.select_option(SHOP_B)
    expect(page.locator("#shopNameLabel")).to_have_text("المحل الثاني")
    expect(page.locator(".ship")).to_have_count(0)
    page.get_by_role("button", name="تسجيل الخروج").click()
    expect(page.locator("[name=email]")).to_be_visible()
    expect(page.locator("#shopNameLabel")).to_have_count(0)
    assert not errors, errors
    page.close()



def test_onboarding(browser, join):
    page = browser.new_page(viewport={"width": 390, "height": 840})
    active_shop = None
    requested = False
    approved = False

    def serve(route):
        nonlocal active_shop, requested
        request = route.request
        path = request.url.removeprefix(ORIGIN).split("?")[0]
        if path == "/hosted.html":
            route.fulfill(path=ROOT / "hosted.html")
        elif path == "/auth/v1/token":
            route.fulfill(json={
                "access_token": "test-access-token", "refresh_token": "test-refresh-token",
                "expires_at": int(time()) + 3600, "expires_in": 3600,
                "user": {"id": USER_ID, "email": "sok@example.com"},
            })
        elif path == "/rest/v1/shops":
            route.fulfill(json=[{"id": active_shop or SHOP_A, "name": "Sok"}] if active_shop or approved else [])
        elif path == "/rest/v1/shop_members":
            route.fulfill(json={"is_owner": not join})
        elif path == "/rest/v1/rpc/read_ledger":
            route.fulfill(json={**ledger("Sok"),"carriers":[],"farmers":[]})
        elif path == "/rest/v1/rpc/shop_onboarding":
            args = request.post_data_json
            action = args["p_action"]
            if action == "create":
                assert args["p_value"] == "Sok"
                active_shop = args["p_shop"]
                route.fulfill(json={"shop_id": active_shop})
            elif action == "use_code":
                assert args["p_value"] == SHOP_A
                requested = True
                route.fulfill(json={"status": "pending"})
            elif action == "review":
                route.fulfill(json=[{"user_id": USER_ID, "email": "long-address-for-narrow-screens@example.com"}])
            elif action == "generate":
                route.fulfill(json={"code": SHOP_B})
            elif action == "my_requests":
                route.fulfill(json=[{"shop_name": "Sok", "status": "pending"}] if requested else [])
            else:
                route.abort()
        else:
            route.abort()

    page.route("**/*", serve)
    page.goto(ORIGIN + "/hosted.html")
    page.locator("[name=email]").fill("sok@example.com")
    page.locator("[name=password]").fill("password-for-stub")
    page.get_by_role("button", name="دخول", exact=True).click()
    dialog = page.get_by_role("dialog", name="مرحبًا بك في سوق")
    expect(dialog).to_be_visible()
    if join:
        dialog.get_by_label("رمز دعوة أو طلب انضمام").fill(SHOP_A)
        dialog.get_by_role("button", name="استخدم الرمز").click()
        expect(dialog.get_by_role("listitem")).to_contain_text("بانتظار موافقة المالك")
        expect(page.locator("#shopNameLabel")).to_have_count(0)
        approved = True
        dialog.get_by_role("button", name="تحقّق من الموافقة").click()
    else:
        dialog.get_by_label("اسم المحل الجديد").fill("Sok")
        dialog.get_by_role("button", name="أنشئ محلك").click()
    expect(page.locator("#shopNameLabel")).to_have_text("Sok")
    expect(dialog).to_have_count(0)
    expect(page.get_by_role("button", name="الوصول إلى المحل")).to_have_count(0 if join else 1)
    page.set_viewport_size({"width":320,"height":720})
    if not join:
        page.get_by_role("button", name="الوصول إلى المحل").click()
        page.get_by_role("button", name="إنشاء دعوة لمرة واحدة").click()
        code = page.locator("#generated-code")
        expect(code).to_have_value(SHOP_B)
        assert code.evaluate("e=>e.scrollWidth<=e.clientWidth && e.scrollHeight<=e.clientHeight")
        assert page.locator("#dShopAccess").evaluate("e=>e.scrollWidth<=e.clientWidth")
        page.keyboard.press("Escape")
    page.locator('.first-arrival [data-open=trip]').click()
    expect(page.locator("[data-create=carriers]")).to_be_visible()
    expect(page.locator("[data-create=farmers]")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.close()


def test_expired_invite(browser):
    page = browser.new_page(viewport={"width":320,"height":640}, color_scheme="dark")
    page.route("**/*",lambda route: route.fulfill(path=ROOT / "hosted.html") if route.request.url.startswith(ORIGIN + "/hosted.html") else route.abort())
    page.goto(ORIGIN + "/hosted.html?setup=invite")
    expect(page.get_by_role("alert")).to_contain_text("تعذّر فتح الدعوة")
    page.get_by_role("link",name="العودة إلى تسجيل الدخول").click()
    expect(page.locator("[name=email]")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        for width in (390, 1440):
            test_hosted(browser, width)
        test_onboarding(browser, join=False)
        test_onboarding(browser, join=True)
        test_expired_invite(browser)
        browser.close()
    print("Hosted Chromium passed sign-in, posting retry, history, shop isolation at 390px and 1440px, and shop onboarding")
