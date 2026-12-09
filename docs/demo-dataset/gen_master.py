"""IDs are deliberately fake-looking: TINs start 999-, SSS/PhilHealth start 00-, Pag-IBIG 0000-, mobiles +63 917 555 xxxx, emails @*.demo.example (RFC 2606 reserved TLD).
Deterministic reference master data for the BluearmERP PH demo dataset.
Fixed seed -> identical output every run. All names are fictional."""
import csv, json, random
R = random.Random(20261209)
OUT = "master"

def w(name, rows, cols):
    with open(f"{OUT}/{name}", "w", newline="", encoding="utf-8") as f:
        wr = csv.DictWriter(f, fieldnames=cols); wr.writeheader(); [wr.writerow(r) for r in rows]

# ---------- branches / locations (maps to inv_locations) ----------
branches = [
 dict(location_code="CEB", location_name="Cebu City Branch", location_type="location", barangay="Lahug", city="Cebu City", province="Cebu", zip="6000", role="branch", opened="2019-03-01"),
 dict(location_code="MND", location_name="Mandaue Branch", location_type="location", barangay="Subangdaku", city="Mandaue City", province="Cebu", zip="6014", role="branch", opened="2020-08-15"),
 dict(location_code="LLC", location_name="Lapu-Lapu Branch", location_type="location", barangay="Pusok", city="Lapu-Lapu City", province="Cebu", zip="6015", role="branch", opened="2023-02-01"),
 dict(location_code="WH1", location_name="Mandaue Warehouse", location_type="factory", barangay="Tipolo", city="Mandaue City", province="Cebu", zip="6014", role="warehouse", opened="2020-08-15"),
 dict(location_code="TRN", location_name="In Transit (inter-branch)", location_type="location", barangay="", city="", province="", zip="", role="transit", opened="2020-08-15"),
]
w("branches.csv", branches, list(branches[0].keys()))

# ---------- products (inv_items + inv_item_categories) ----------
# vat: V12 = 12% VAT-inclusive shelf price, VEX = VAT-exempt (basic agri), all prices PHP
cats = {
 "RIC":("Rice & Grains",[("Well-milled Rice 25kg sack",1180,1380,"VEX","sack"),("Premium Jasmine-type Rice 25kg",1350,1580,"VEX","sack"),("Well-milled Rice 5kg",245,290,"VEX","bag"),("Brown Rice 2kg",130,165,"VEX","bag"),("Glutinous Rice 1kg",68,88,"VEX","bag"),("Corn Grits 1kg",48,62,"VEX","bag")]),
 "EGG":("Eggs & Fresh",[("Fresh Eggs Medium (tray of 30)",210,255,"VEX","tray"),("Fresh Eggs Large (tray of 30)",235,285,"VEX","tray"),("Red Onion 1kg",120,160,"VEX","kg"),("Garlic 1kg",130,170,"VEX","kg")]),
 "CAN":("Canned Goods",[("Sardines in Tomato Sauce 155g",19,26,"V12","can"),("Corned Beef 150g",36,48,"V12","can"),("Meat Loaf 150g",22,30,"V12","can"),("Tuna Flakes in Oil 180g",33,44,"V12","can"),("Liver Spread 85g",18,25,"V12","can"),("Evaporated Milk 370ml",31,40,"V12","can"),("Condensed Milk 300ml",44,57,"V12","can"),("Fruit Cocktail 836g",88,112,"V12","can")]),
 "NDL":("Noodles & Pasta",[("Instant Noodles Chicken 55g",8.5,12,"V12","pack"),("Instant Pancit Canton 60g",10,14,"V12","pack"),("Spaghetti Pasta 1kg",68,89,"V12","pack"),("Bihon Rice Noodles 500g",42,56,"V12","pack"),("Instant Noodles (case of 72)",590,790,"V12","case")]),
 "CND":("Condiments & Cooking",[("Soy Sauce 1L",38,52,"V12","bottle"),("Cane Vinegar 1L",30,42,"V12","bottle"),("Fish Sauce 750ml",40,55,"V12","bottle"),("Cooking Oil (Palm) 1L",82,105,"V12","bottle"),("Cooking Oil (Palm) 18L tin",1280,1520,"V12","tin"),("Iodized Salt 1kg",22,30,"V12","pack"),("White Sugar 1kg",72,88,"V12","pack"),("Brown Sugar 1kg",66,82,"V12","pack"),("Banana Ketchup 320g",24,33,"V12","bottle"),("Oyster Sauce 405g",58,76,"V12","bottle")]),
 "BEV":("Beverages",[("Purified Water 500ml (case of 24)",165,228,"V12","case"),("Purified Water 6L",42,60,"V12","bottle"),("Cola 1.5L",58,75,"V12","bottle"),("Orange Juice Drink 1L",45,62,"V12","pack"),("3-in-1 Coffee Mix (pack of 30)",165,215,"V12","pack"),("Instant Coffee Jar 100g",115,150,"V12","jar"),("Powdered Chocolate Drink 1kg",210,268,"V12","pack"),("Energy Drink 250ml",24,32,"V12","bottle")]),
 "SNK":("Snacks & Biscuits",[("Cream Crackers 250g",40,54,"V12","pack"),("Chocolate Sandwich Cookies 10s",52,68,"V12","pack"),("Potato Chips 100g",38,52,"V12","pack"),("Corn Snack 70g",17,24,"V12","pack"),("Peanut Brittle 100g",30,42,"V12","pack"),("Dried Mango 100g",62,85,"V12","pack")]),
 "DRY":("Dairy & Chilled",[("Powdered Milk 1kg",370,455,"V12","pack"),("Cheese Block 440g",168,210,"V12","pack"),("Butter 225g",118,150,"V12","pack"),("Hotdog Regular 1kg",175,225,"V12","pack"),("Longganisa 500g",120,158,"V12","pack"),("Frozen Chicken Whole (per kg)",175,215,"V12","kg")]),
 "PER":("Personal Care",[("Bath Soap 135g",36,48,"V12","bar"),("Shampoo Sachet (strip of 12)",58,78,"V12","strip"),("Toothpaste 150g",88,115,"V12","tube"),("Toothbrush Medium",28,40,"V12","pc"),("Deodorant Roll-on 40ml",72,95,"V12","pc"),("Sanitary Napkin (pack of 8)",38,52,"V12","pack"),("Baby Diaper Medium (pack of 24)",345,425,"V12","pack"),("Isopropyl Alcohol 70% 500ml",58,78,"V12","bottle")]),
 "HHC":("Household Cleaning",[("Laundry Powder 1kg",98,128,"V12","pack"),("Laundry Bar 390g",22,30,"V12","bar"),("Fabric Conditioner 1L",95,125,"V12","pack"),("Dishwashing Liquid 500ml",58,78,"V12","bottle"),("Bleach 1L",42,58,"V12","bottle"),("Toilet Bowl Cleaner 500ml",68,92,"V12","bottle"),("Trash Bags XL (pack of 10)",45,62,"V12","pack"),("Tissue Roll 2-ply (pack of 12)",120,158,"V12","pack")]),
 "HRD":("Home & Hardware Basics",[("LED Bulb 9W",58,85,"V12","pc"),("Extension Cord 3m",165,235,"V12","pc"),("AA Battery (pack of 4)",62,88,"V12","pack"),("Plastic Pail 16L",95,135,"V12","pc"),("Broom (soft)",85,120,"V12","pc"),("Mosquito Coil (box of 10)",32,45,"V12","box"),("LPG Refill 11kg",880,1050,"V12","tank"),("Charcoal 2kg",55,78,"V12","bag")]),
 "SVC":("Services",[("Delivery Fee - Metro Cebu",0,150,"V12","trip"),("Delivery Fee - Outside Metro Cebu",0,450,"V12","trip")]),
}
products=[]; n=0
for code,(cname,items) in cats.items():
    for i,(name,cost,price,vat,uom) in enumerate(items,1):
        n+=1
        sku=f"{code}-{i:03d}"
        seasonal = "dec_peak" if code in ("CAN","DRY","BEV","SNK") or "Fruit" in name or "Cheese" in name else ("rainy_peak" if code=="NDL" else "flat")
        reorder = 0 if code=="SVC" else max(6, int(R.uniform(10,60)))
        products.append(dict(sku=sku, item_name=name, category_code=code, category_name=cname, uom=uom,
            purchase_price=f"{cost:.2f}", sales_price=f"{price:.2f}", vip_price=f"{price*0.96:.2f}",
            vat_class=vat, track_inventory="false" if code=="SVC" else "true",
            track_lot="true" if code in ("DRY","PER") and R.random()<0.5 else "false",
            reorder_level=reorder, seasonality=seasonal,
            barcode="" if code=="SVC" else f"200{n:09d}"))
w("products.csv", products, list(products[0].keys()))

# ---------- suppliers (inv_partners kind vendor) ----------
sup_names=["Visayas Staples Distribution Inc.","Cebu Grainhub Trading","Mactan Coastal Foods Corp.","Lahug Packaging Supply","Banilad Household Goods Dist.","Talisay Beverage Depot","Consolacion Fresh Farms Coop.","Minglanilla Snack Makers","Central Visayas Personal Care Supply","Opon Hardware & Electrical","Mandaue Cold Chain Services","Pardo LPG Refilling Station"]
suppliers=[]
terms=[30,30,45,15,30,7,0,15,30,30,15,0]
for i,s in enumerate(sup_names,1):
    suppliers.append(dict(partner_code=f"V{i:04d}", partner_kind="vendor", company_name=s,
      contact_name=R.choice(["Ma. Teresa","Jun","Rowena","Arnel","Liza","Ramon","Cecilia","Dodong","Marivic","Ernesto"])+" "+R.choice(["Abellana","Cabahug","Dela Pena","Ouano","Seno","Tumulak","Alcoseba","Pepito","Sanchez","Lim"]),
      tin=f"999-{R.randint(100,999)}-{R.randint(100,999)}-00000",
      vat_registered="false" if "Coop" in s else "true",
      payment_terms_days=terms[i-1], mobile=f"+63 917 555 {1000+i}",
      email=f"ap{i}@supplier.demo.example", city=R.choice(["Cebu City","Mandaue City","Lapu-Lapu City","Talisay City","Consolacion"]),
      supplies=",".join(R.sample(list(cats.keys())[:-1],2)), status="active"))
suppliers.append(dict(partner_code="V0013", partner_kind="vendor", company_name="Old Supplier (inactive)", contact_name="", tin="", vat_registered="false", payment_terms_days=0, mobile="", email="", city="", supplies="", status="inactive"))
w("suppliers.csv", suppliers, list(suppliers[0].keys()))

# ---------- customers ----------
cust=[]
types=[("Sari-sari store",15,8000,30),("Carinderia",7,5000,10),("School canteen",30,25000,4),("Small hotel / pension",30,40000,3),("Office pantry",30,15000,3)]
brgys={"Cebu City":["Lahug","Guadalupe","Talamban","Mabolo","Banilad","Kasambagan","Apas","Tisa"],"Mandaue City":["Subangdaku","Banilad","Bakilid","Tipolo","Looc","Centro"],"Lapu-Lapu City":["Pusok","Basak","Gun-ob","Marigondon","Pajo","Agus"]}
fn=["Aling Nena","Mang Ben","Tita Lory","Kuya Jojo","Ate Joy","Nanay Cora","Tatay Pido","Ate Weng","Kuya Lito","Manang Inday"]
k=0
for t,days,limit,count in types:
    for j in range(count):
        k+=1; city=R.choice(list(brgys)); b=R.choice(brgys[city])
        owner=R.choice(fn)
        name = f"{owner.split()[-1]}'s Store - {b}" if t=="Sari-sari store" else (f"Kusina ni {owner.split()[-1]} ({b})" if t=="Carinderia" else (f"{b} Learning Center Canteen" if t=="School canteen" else (f"{b} Pension House" if t.startswith("Small hotel") else f"{b} Business Center Pantry")))
        cust.append(dict(partner_code=f"C{k:04d}", partner_kind="customer", company_name=name, customer_type=t,
            contact_name=owner, tin=(f"999-{R.randint(100,999)}-{R.randint(100,999)}-00000" if t!="Sari-sari store" or R.random()<0.3 else ""),
            vat_registered="true" if t in ("Small hotel / pension","Office pantry") else "false",
            payment_terms_days=days, credit_limit=limit, home_branch={"Cebu City":"CEB","Mandaue City":"MND","Lapu-Lapu City":"LLC"}[city],
            barangay=b, city=city, mobile=f"+63 917 555 {2000+k}",
            email=f"c{k}@customer.demo.example", payer_profile=R.choice(["on_time","on_time","on_time","late_15","late_45","partial"]),
            zero_rated="false", status="active"))
cust.append(dict(partner_code="C9001", partner_kind="customer", company_name="Mactan Export Garments Inc. (ecozone, zero-rated sample)", customer_type="Ecozone exporter",
  contact_name="Purchasing Dept.", tin="999-118-554-00000", vat_registered="true", payment_terms_days=30, credit_limit=60000, home_branch="LLC",
  barangay="Ibo", city="Lapu-Lapu City", mobile="+63 917 555 0190", email="purchasing@customer.demo.example", payer_profile="on_time", zero_rated="true", status="active"))
cust.append(dict(partner_code="C0000", partner_kind="customer", company_name="Walk-in Customer", customer_type="Walk-in", contact_name="", tin="", vat_registered="false",
  payment_terms_days=0, credit_limit=0, home_branch="", barangay="", city="", mobile="", email="", payer_profile="cash", zero_rated="false", status="active"))
w("customers.csv", cust, list(cust[0].keys()))

# ---------- employees ----------
roles=[("Owner / General Manager","ADM",None,1),("Bookkeeper","ADM",28000,1),("Purchasing Officer","ADM",22000,1),("Branch Manager","BR",26000,3),("Cashier","BR",15500,6),("Stock Clerk","BR",15000,6),("Warehouse Lead","WH",19000,1),("Warehouse Helper","WH",14500,3),("Delivery Driver","WH",16500,2),("Delivery Helper","WH",14500,2)]
first=["Mark","Jenny","Rodel","Kristine","Jayson","Mary Ann","Joel","Rhea","Christian","Lovely","Ariel","Shiela","Jomar","Grace","Ronald","Princess","Eduardo","Joanna","Ryan","Michelle","Dennis","April","Noel","Camille","Rey","Diane","Alvin","Kaye","Jerome","Faith"]
last=["Abella","Bacalso","Cañete","Durano","Enad","Fernandez","Gabuya","Hermosa","Ibañez","Jumao-as","Labra","Mabini","Navarro","Ompad","Pacaña","Quijano","Rosales","Sitoy","Tabada","Uy","Villaflor","Yap","Zamora","Bacus","Lapitan","Omega","Remedio","Baring","Cuizon","Tan"]
emp=[]; e=0; brs=["CEB","MND","LLC"]
for title,grp,sal,count in roles:
    for j in range(count):
        e+=1
        loc = "CEB" if grp=="ADM" else ("WH1" if grp=="WH" else brs[j%3])
        emp.append(dict(employee_no=f"E{e:04d}", full_name=f"{first[e-1]} {last[e-1]}", job_title=title,
          department={"ADM":"Admin & Finance","BR":"Store Operations","WH":"Warehouse & Delivery"}[grp], location_code=loc,
          monthly_basic=("" if sal is None else sal), pay_basis="monthly", pay_frequency="semi-monthly",
          hire_months_ago=R.randint(3,70), sss_no=f"00-{R.randint(1000000,9999999)}-{R.randint(0,9)}",
          philhealth_no=f"00-{R.randint(100000000,999999999)}-{R.randint(0,9)}",
          pagibig_no=f"0000-{R.randint(1000,9999)}-{R.randint(1000,9999)}",
          tin=f"999-{R.randint(100,999)}-{R.randint(100,999)}-00000",
          persona=("owner" if title.startswith("Owner") else "bookkeeper" if title=="Bookkeeper" else "branch_manager" if title=="Branch Manager" else "cashier_stock_clerk" if title in ("Cashier","Stock Clerk") else ""),
          status="active"))
emp[-1]["status"]="resigned"
w("employees.csv", emp, list(emp[0].keys()))

# ---------- chart of accounts: mirrors seed_ph_sme_chart_of_accounts (migration 226) ----------
coa=[("1010","Cash on Hand","asset","existing"),("1020","Petty Cash Fund","asset","existing"),("1030","Cash in Bank","asset","existing"),("1031","BDO Savings","asset","existing - rename for demo to 'Bank - Savings' (avoid real bank names) or keep; user decision"),("1032","BPI Checking","asset","existing - see note above"),("1033","GCash / Maya","asset","existing"),("1100","Accounts Receivable - Trade","asset","existing"),("1110","Allowance for Doubtful Accounts","asset","existing"),("1200","Inventory - Merchandise","asset","existing"),("1300","Prepaid Expenses","asset","existing"),("1310","Input VAT","asset","existing"),("1500","Property & Equipment","asset","existing"),("1510","Accumulated Depreciation","asset","existing"),("2010","Accounts Payable - Trade","liability","existing"),("2020","Accrued Expenses","liability","existing"),("2030","Output VAT","liability","existing"),("2040","Withholding Tax Payable","liability","existing"),("2050","SSS / PhilHealth / Pag-IBIG Payable","liability","existing"),("2100","Loans Payable - Short Term","liability","existing"),("3010","Owner's Capital","equity","existing"),("3020","Owner's Drawings","equity","existing"),("3090","Retained Earnings","equity","existing"),("3099","Current Year Profit or Loss","equity","existing"),("4010","Sales - Goods","income","existing"),("4020","Sales - Services","income","existing"),("4030","Sales Returns & Allowances","income","existing"),("5010","Cost of Goods Sold","expense","existing"),("5100","Salaries & Wages","expense","existing"),("5105","Sales Commissions","expense","existing"),("5110","SSS / PhilHealth / Pag-IBIG - Employer Share","expense","existing"),("5120","Rent Expense","expense","existing"),("5130","Utilities","expense","existing"),("5140","Office Supplies","expense","existing"),("5150","Professional Fees","expense","existing"),("5160","Depreciation Expense","expense","existing"),("5170","Bad Debts Expense","expense","existing"),("5180","Bank Charges & Interest","expense","existing"),("5190","Miscellaneous Expense","expense","existing"),("5555","Production Cost","expense","existing"),
     ("1040","Cash in Transit / Undeposited Collections","asset","PROPOSED (optional) - only if the generator needs it; confirm with user"),("2060","13th Month Pay Payable","liability","PROPOSED (optional) - else accrue to 2020"),("5115","13th Month Pay Expense","expense","PROPOSED (optional) - else book to 5100"),("5135","Delivery & Fuel","expense","PROPOSED (optional) - else 5190")]
w("chart_of_accounts.csv",[dict(account_code=a,account_name=b,account_type=c,source=d) for a,b,c,d in coa],["account_code","account_name","account_type","source"])

# ---------- tax types ----------
tax=[dict(tax_code="VAT12-INC",name="VAT 12% (price includes VAT)",tax_mode="included",rate_percent=12,use="Default for goods"),
     dict(tax_code="VAT12-EXC",name="VAT 12% (added on top)",tax_mode="excluded",rate_percent=12,use="B2B quotes to VAT-registered buyers"),
     dict(tax_code="VAT-EXEMPT",name="VAT-exempt",tax_mode="none",rate_percent=0,use="Rice, fresh eggs, fresh produce (basic agricultural)"),
     dict(tax_code="ZERO-RATED",name="Zero-rated (0%)",tax_mode="included",rate_percent=0,use="Sales to the ecozone exporter customer C9001 only"),
     dict(tax_code="NON-VAT",name="Non-VAT seller (purchase side)",tax_mode="none",rate_percent=0,use="Purchases from non-VAT suppliers (e.g., the coop)")]
w("tax_types.csv",tax,list(tax[0].keys()))

json.dump({
 "note":"Reference rates for generating sample payslips only. Verify against the app's hr_statutory_packages rows before use; rates change by law. Not advice.",
 "pay_frequency":"semi-monthly","cutoffs":[{"period":"1st","days":"1-15","pay_date":"20th"},{"period":"2nd","days":"16-end","pay_date":"5th of next month"}],
 "sss_2025":{"total_rate":0.15,"employee_rate":0.05,"employer_rate":0.10,"msc_floor":5000,"msc_ceiling":35000,"msc_step":500,"split":"deduct in 2nd cutoff (generator choice)"},
 "philhealth_2025":{"rate":0.05,"split":"50/50","income_floor":10000,"income_ceiling":100000},
 "pagibig":{"employee_rate":0.02,"employer_rate":0.02,"max_monthly_fund_salary":10000},
 "withholding_tax_semi_monthly_2023_onward":[[0,10417,0,0],[10417,16666,0,0.15],[16667,33332,1250,0.20],[33333,83332,5416.67,0.25],[83333,333332,20416.67,0.30],[333333,None,100416.67,0.35]],
 "withholding_order":"taxable = gross - (SSS EE + PhilHealth EE + Pag-IBIG EE); tax = base + rate*(taxable - bracket_floor)",
 "thirteenth_month":{"formula":"total basic salary earned in calendar year / 12","pay_by":"December 24","tax":"exempt up to PHP 90,000 combined with other benefits"},
 "holiday_premiums":{"regular_holiday_worked":2.0,"special_non_working_worked":1.3,"regular_holiday_unworked_paid":1.0}
}, open(f"{OUT}/payroll_rules_reference.json","w"), indent=2)

json.dump({"note":"Rules, not fixed dates, so data never looks stale. Movable holidays are proclaimed yearly: generator reads a per-year table if present, else uses these approximations.",
 "regular":[["01-01","New Year's Day"],["04-09","Araw ng Kagitingan"],["05-01","Labor Day"],["06-12","Independence Day"],["last-monday-08","National Heroes Day"],["11-30","Bonifacio Day"],["12-25","Christmas Day"],["12-30","Rizal Day"],["movable","Maundy Thursday"],["movable","Good Friday"],["movable","Eid'l Fitr"],["movable","Eid'l Adha"]],
 "special_non_working":[["08-21","Ninoy Aquino Day"],["11-01","All Saints' Day"],["11-02","All Souls' Day (often declared)"],["12-08","Feast of the Immaculate Conception"],["12-24","Christmas Eve"],["12-31","Last day of the year"],["movable","Black Saturday"],["movable","Chinese New Year"]],
 "local_cebu":[["third-sunday-01","Sinulog (Cebu City; demand spike, not a national holiday)"]]},
 open(f"{OUT}/holidays_rules.json","w"), indent=2)

json.dump({"pos_tender_mix":{"cash":0.58,"gcash":0.24,"maya":0.07,"qrph":0.04,"card":0.07},
 "b2b_collection_mix_official_receipts":{"cash":0.25,"bank_transfer":0.55,"check":0.20,"note":"fin_official_receipts.payment_method allows cash/check/bank_transfer (some migrations add note/other/card). Record GCash/Maya B2B payments as bank_transfer with reference_no 'GCASH-...' and post to account 1033."},
 "supplier_payment_mix":{"bank_transfer":0.7,"check":0.3},
 "monthly_seasonality_index":{"1":0.92,"2":0.88,"3":0.95,"4":0.97,"5":1.0,"6":1.05,"7":0.98,"8":0.96,"9":1.0,"10":1.05,"11":1.15,"12":1.45},
 "weekday_index":{"Mon":0.9,"Tue":0.92,"Wed":0.95,"Thu":0.97,"Fri":1.08,"Sat":1.2,"Sun":0.98},
 "branch_weight":{"CEB":0.42,"MND":0.36,"LLC":0.22},
 "payday_bump":{"days":[15,16,30,31,1],"multiplier":1.18}}, open(f"{OUT}/sales_patterns.json","w"), indent=2)
print(len(products),"products",len(suppliers),"suppliers",len(cust),"customers",len(emp),"employees")
