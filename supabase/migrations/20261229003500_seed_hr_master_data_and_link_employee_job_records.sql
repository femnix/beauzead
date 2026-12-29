
create table if not exists public.currencies (
  code text primary key check (code ~ '^[A-Z]{3}$'),
  name text not null unique check (char_length(btrim(name)) between 2 and 100),
  symbol text not null check (char_length(btrim(symbol)) between 1 and 12),
  decimal_places integer not null default 2,
  sort_order integer not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.countries (
  iso2 text primary key check (iso2 ~ '^[A-Z]{2}$'),
  iso3 text not null unique check (iso3 ~ '^[A-Z]{3}$'),
  name text not null unique check (char_length(btrim(name)) between 2 and 100),
  phone_code text,
  currency_code text references public.currencies(code) on update cascade on delete restrict,
  sort_order integer not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.job_categories (
  code text primary key check (code ~ '^[a-z][a-z0-9_]{1,49}$'),
  name text not null unique check (char_length(btrim(name)) between 2 and 100),
  description text, sort_order integer not null default 100,
  is_active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.employee_types (
  code text primary key check (code ~ '^[a-z][a-z0-9_]{1,49}$'),
  name text not null unique check (char_length(btrim(name)) between 2 and 100),
  description text, sort_order integer not null default 100,
  is_active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.work_shifts (
  code text primary key check (code ~ '^[a-z][a-z0-9_]{1,49}$'),
  name text not null unique check (char_length(btrim(name)) between 2 and 100),
  start_time time, end_time time, description text,
  sort_order integer not null default 100, is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.leave_types (
  code text primary key check (code ~ '^[a-z][a-z0-9_]{1,49}$'),
  name text not null unique check (char_length(btrim(name)) between 2 and 100),
  description text, sort_order integer not null default 100,
  is_active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.education_levels (
  code text primary key check (code ~ '^[a-z][a-z0-9_]{1,49}$'),
  name text not null unique check (char_length(btrim(name)) between 2 and 100),
  description text, sort_order integer not null default 100,
  is_active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.marital_statuses (
  code text primary key check (code ~ '^[a-z][a-z0-9_]{1,49}$'),
  name text not null unique check (char_length(btrim(name)) between 2 and 100),
  description text, sort_order integer not null default 100,
  is_active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
insert into public.currencies(code,name,symbol) values
('AED','United Arab Emirates Dirham','AED'),
('AFN','Afghan Afghani','AFN'),
('ALL','Albanian Lek','ALL'),
('AMD','Armenian Dram','AMD'),
('AOA','Angolan Kwanza','AOA'),
('ARS','Argentine Peso','ARS'),
('AUD','Australian Dollar','A$'),
('AWG','Aruban Florin','AWG'),
('AZN','Azerbaijani Manat','AZN'),
('BAM','Bosnia-Herzegovina Convertible Mark','BAM'),
('BBD','Barbadian Dollar','BBD'),
('BDT','Bangladeshi Taka','BDT'),
('BGN','Bulgarian Lev','BGN'),
('BHD','Bahraini Dinar','BHD'),
('BIF','Burundian Franc','BIF'),
('BMD','Bermudan Dollar','BMD'),
('BND','Brunei Dollar','BND'),
('BOB','Bolivian Boliviano','BOB'),
('BRL','Brazilian Real','R$'),
('BSD','Bahamian Dollar','BSD'),
('BTN','Bhutanese Ngultrum','BTN'),
('BWP','Botswanan Pula','BWP'),
('BYN','Belarusian Ruble','BYN'),
('BZD','Belize Dollar','BZD'),
('CAD','Canadian Dollar','CA$'),
('CDF','Congolese Franc','CDF'),
('CHF','Swiss Franc','CHF'),
('CLP','Chilean Peso','CLP'),
('CNY','Chinese Yuan','CN¥'),
('COP','Colombian Peso','COP'),
('CRC','Costa Rican Colón','CRC'),
('CUP','Cuban Peso','CUP'),
('CVE','Cape Verdean Escudo','CVE'),
('CZK','Czech Koruna','CZK'),
('DJF','Djiboutian Franc','DJF'),
('DKK','Danish Krone','DKK'),
('DOP','Dominican Peso','DOP'),
('DZD','Algerian Dinar','DZD'),
('EGP','Egyptian Pound','EGP'),
('ERN','Eritrean Nakfa','ERN'),
('ETB','Ethiopian Birr','ETB'),
('EUR','Euro','€'),
('FJD','Fijian Dollar','FJD'),
('FKP','Falkland Islands Pound','FKP'),
('GBP','British Pound','£'),
('GEL','Georgian Lari','GEL'),
('GHS','Ghanaian Cedi','GHS'),
('GIP','Gibraltar Pound','GIP'),
('GMD','Gambian Dalasi','GMD'),
('GNF','Guinean Franc','GNF'),
('GTQ','Guatemalan Quetzal','GTQ'),
('GYD','Guyanaese Dollar','GYD'),
('HKD','Hong Kong Dollar','HK$'),
('HNL','Honduran Lempira','HNL'),
('HTG','Haitian Gourde','HTG'),
('HUF','Hungarian Forint','HUF'),
('IDR','Indonesian Rupiah','IDR'),
('ILS','Israeli New Shekel','₪'),
('INR','Indian Rupee','₹'),
('IQD','Iraqi Dinar','IQD'),
('IRR','Iranian Rial','IRR'),
('ISK','Icelandic Króna','ISK'),
('JMD','Jamaican Dollar','JMD'),
('JOD','Jordanian Dinar','JOD'),
('JPY','Japanese Yen','¥'),
('KES','Kenyan Shilling','KES'),
('KGS','Kyrgystani Som','KGS'),
('KHR','Cambodian Riel','KHR'),
('KMF','Comorian Franc','KMF'),
('KPW','North Korean Won','KPW'),
('KRW','South Korean Won','₩'),
('KWD','Kuwaiti Dinar','KWD'),
('KYD','Cayman Islands Dollar','KYD'),
('KZT','Kazakhstani Tenge','KZT'),
('LAK','Laotian Kip','LAK'),
('LBP','Lebanese Pound','LBP'),
('LKR','Sri Lankan Rupee','LKR'),
('LRD','Liberian Dollar','LRD'),
('LSL','Lesotho Loti','LSL'),
('LYD','Libyan Dinar','LYD'),
('MAD','Moroccan Dirham','MAD'),
('MDL','Moldovan Leu','MDL'),
('MGA','Malagasy Ariary','MGA'),
('MKD','Macedonian Denar','MKD'),
('MMK','Myanmar Kyat','MMK'),
('MNT','Mongolian Tugrik','MNT'),
('MOP','Macanese Pataca','MOP'),
('MRU','Mauritanian Ouguiya','MRU'),
('MUR','Mauritian Rupee','MUR'),
('MVR','Maldivian Rufiyaa','MVR'),
('MWK','Malawian Kwacha','MWK'),
('MXN','Mexican Peso','MX$'),
('MYR','Malaysian Ringgit','MYR'),
('MZN','Mozambican Metical','MZN'),
('NAD','Namibian Dollar','NAD'),
('NGN','Nigerian Naira','NGN'),
('NIO','Nicaraguan Córdoba','NIO'),
('NOK','Norwegian Krone','NOK'),
('NPR','Nepalese Rupee','NPR'),
('NZD','New Zealand Dollar','NZ$'),
('OMR','Omani Rial','OMR'),
('PAB','Panamanian Balboa','PAB'),
('PEN','Peruvian Sol','PEN'),
('PGK','Papua New Guinean Kina','PGK'),
('PHP','Philippine Peso','₱'),
('PKR','Pakistani Rupee','PKR'),
('PLN','Polish Zloty','PLN'),
('PYG','Paraguayan Guarani','PYG'),
('QAR','Qatari Riyal','QAR'),
('RON','Romanian Leu','RON'),
('RSD','Serbian Dinar','RSD'),
('RUB','Russian Ruble','RUB'),
('RWF','Rwandan Franc','RWF'),
('SAR','Saudi Riyal','SAR'),
('SBD','Solomon Islands Dollar','SBD'),
('SCR','Seychellois Rupee','SCR'),
('SDG','Sudanese Pound','SDG'),
('SEK','Swedish Krona','SEK'),
('SGD','Singapore Dollar','SGD'),
('SHP','St. Helena Pound','SHP'),
('SLE','Sierra Leonean Leone','SLE'),
('SOS','Somali Shilling','SOS'),
('SRD','Surinamese Dollar','SRD'),
('SSP','South Sudanese Pound','SSP'),
('STN','São Tomé & Príncipe Dobra','STN'),
('SYP','Syrian Pound','SYP'),
('SZL','Swazi Lilangeni','SZL'),
('THB','Thai Baht','THB'),
('TJS','Tajikistani Somoni','TJS'),
('TMT','Turkmenistani Manat','TMT'),
('TND','Tunisian Dinar','TND'),
('TOP','Tongan Paʻanga','TOP'),
('TRY','Turkish Lira','TRY'),
('TTD','Trinidad & Tobago Dollar','TTD'),
('TWD','New Taiwan Dollar','NT$'),
('TZS','Tanzanian Shilling','TZS'),
('UAH','Ukrainian Hryvnia','UAH'),
('UGX','Ugandan Shilling','UGX'),
('USD','US Dollar','$'),
('UYU','Uruguayan Peso','UYU'),
('UZS','Uzbekistani Som','UZS'),
('VES','Venezuelan Bolívar','VES'),
('VND','Vietnamese Dong','₫'),
('VUV','Vanuatu Vatu','VUV'),
('WST','Samoan Tala','WST'),
('XAF','Central African CFA Franc','FCFA'),
('XCD','East Caribbean Dollar','EC$'),
('XCG','Caribbean guilder','Cg.'),
('XOF','West African CFA Franc','F CFA'),
('XPF','CFP Franc','CFPF'),
('YER','Yemeni Rial','YER'),
('ZAR','South African Rand','ZAR'),
('ZMW','Zambian Kwacha','ZMW'),
('ZWG','Zimbabwean Gold','ZWG')
on conflict(code) do nothing;
insert into public.countries(iso2,iso3,name,phone_code,currency_code) values
('AW','ABW','Aruba','+297','AWG'),
('AF','AFG','Afghanistan','+93','AFN'),
('AO','AGO','Angola','+244','AOA'),
('AI','AIA','Anguilla','+1264','XCD'),
('AX','ALA','Åland Islands','+35818','EUR'),
('AL','ALB','Albania','+355','ALL'),
('AD','AND','Andorra','+376','EUR'),
('AE','ARE','United Arab Emirates','+971','AED'),
('AR','ARG','Argentina','+54','ARS'),
('AM','ARM','Armenia','+374','AMD'),
('AS','ASM','American Samoa','+1684','USD'),
('AQ','ATA','Antarctica',null,null),
('TF','ATF','French Southern Territories',null,'EUR'),
('AG','ATG','Antigua and Barbuda','+1268','XCD'),
('AU','AUS','Australia','+61','AUD'),
('AT','AUT','Austria','+43','EUR'),
('AZ','AZE','Azerbaijan','+994','AZN'),
('BI','BDI','Burundi','+257','BIF'),
('BE','BEL','Belgium','+32','EUR'),
('BJ','BEN','Benin','+229','XOF'),
('BQ','BES','Bonaire, Sint Eustatius and Saba','+599','USD'),
('BF','BFA','Burkina Faso','+226','XOF'),
('BD','BGD','Bangladesh','+880','BDT'),
('BG','BGR','Bulgaria','+359','BGN'),
('BH','BHR','Bahrain','+973','BHD'),
('BS','BHS','Bahamas','+1242','BSD'),
('BA','BIH','Bosnia and Herzegovina','+387','BAM'),
('BL','BLM','Saint Barthélemy','+590','EUR'),
('BY','BLR','Belarus','+375','BYN'),
('BZ','BLZ','Belize','+501','BZD'),
('BM','BMU','Bermuda','+1441','BMD'),
('BO','BOL','Bolivia, Plurinational State of','+591','BOB'),
('BR','BRA','Brazil','+55','BRL'),
('BB','BRB','Barbados','+1246','BBD'),
('BN','BRN','Brunei Darussalam','+673','BND'),
('BT','BTN','Bhutan','+975','BTN'),
('BV','BVT','Bouvet Island',null,'NOK'),
('BW','BWA','Botswana','+267','BWP'),
('CF','CAF','Central African Republic','+236','XAF'),
('CA','CAN','Canada','+1','CAD'),
('CC','CCK','Cocos (Keeling) Islands','+61','AUD'),
('CH','CHE','Switzerland','+41','CHF'),
('CL','CHL','Chile','+56','CLP'),
('CN','CHN','China','+86','CNY'),
('CI','CIV','Côte d''Ivoire','+225','XOF'),
('CM','CMR','Cameroon','+237','XAF'),
('CD','COD','Congo, The Democratic Republic of the','+243','CDF'),
('CG','COG','Congo','+242','XAF'),
('CK','COK','Cook Islands','+682','NZD'),
('CO','COL','Colombia','+57','COP'),
('KM','COM','Comoros','+269','KMF'),
('CV','CPV','Cabo Verde','+238','CVE'),
('CR','CRI','Costa Rica','+506','CRC'),
('CU','CUB','Cuba','+53','CUP'),
('CW','CUW','Curaçao','+599','XCG'),
('CX','CXR','Christmas Island','+61','AUD'),
('KY','CYM','Cayman Islands','+1345','KYD'),
('CY','CYP','Cyprus','+357','EUR'),
('CZ','CZE','Czechia','+420','CZK'),
('DE','DEU','Germany','+49','EUR'),
('DJ','DJI','Djibouti','+253','DJF'),
('DM','DMA','Dominica','+1767','XCD'),
('DK','DNK','Denmark','+45','DKK'),
('DO','DOM','Dominican Republic','+1809','DOP'),
('DZ','DZA','Algeria','+213','DZD'),
('EC','ECU','Ecuador','+593','USD'),
('EG','EGY','Egypt','+20','EGP'),
('ER','ERI','Eritrea','+291','ERN'),
('EH','ESH','Western Sahara','+212','MAD'),
('ES','ESP','Spain','+34','EUR'),
('EE','EST','Estonia','+372','EUR'),
('ET','ETH','Ethiopia','+251','ETB'),
('FI','FIN','Finland','+358','EUR'),
('FJ','FJI','Fiji','+679','FJD'),
('FK','FLK','Falkland Islands (Malvinas)','+500','FKP'),
('FR','FRA','France','+33','EUR'),
('FO','FRO','Faroe Islands','+298','DKK'),
('FM','FSM','Micronesia, Federated States of','+691','USD'),
('GA','GAB','Gabon','+241','XAF'),
('GB','GBR','United Kingdom','+44','GBP'),
('GE','GEO','Georgia','+995','GEL'),
('GG','GGY','Guernsey','+44','GBP'),
('GH','GHA','Ghana','+233','GHS'),
('GI','GIB','Gibraltar','+350','GIP'),
('GN','GIN','Guinea','+224','GNF'),
('GP','GLP','Guadeloupe','+590','EUR'),
('GM','GMB','Gambia','+220','GMD'),
('GW','GNB','Guinea-Bissau','+245','XOF'),
('GQ','GNQ','Equatorial Guinea','+240','XAF'),
('GR','GRC','Greece','+30','EUR'),
('GD','GRD','Grenada','+1473','XCD'),
('GL','GRL','Greenland','+299','DKK'),
('GT','GTM','Guatemala','+502','GTQ'),
('GF','GUF','French Guiana','+594','EUR'),
('GU','GUM','Guam','+1671','USD'),
('GY','GUY','Guyana','+592','GYD'),
('HK','HKG','Hong Kong','+852','HKD'),
('HM','HMD','Heard Island and McDonald Islands',null,'AUD'),
('HN','HND','Honduras','+504','HNL'),
('HR','HRV','Croatia','+385','EUR'),
('HT','HTI','Haiti','+509','USD'),
('HU','HUN','Hungary','+36','HUF'),
('ID','IDN','Indonesia','+62','IDR'),
('IM','IMN','Isle of Man','+44','GBP'),
('IN','IND','India','+91','INR'),
('IO','IOT','British Indian Ocean Territory','+246','USD'),
('IE','IRL','Ireland','+353','EUR'),
('IR','IRN','Iran, Islamic Republic of','+98','IRR'),
('IQ','IRQ','Iraq','+964','IQD'),
('IS','ISL','Iceland','+354','ISK'),
('IL','ISR','Israel','+972','ILS'),
('IT','ITA','Italy','+39','EUR'),
('JM','JAM','Jamaica','+1876','JMD'),
('JE','JEY','Jersey','+44','GBP'),
('JO','JOR','Jordan','+962','JOD'),
('JP','JPN','Japan','+81','JPY'),
('KZ','KAZ','Kazakhstan','+7','KZT'),
('KE','KEN','Kenya','+254','KES'),
('KG','KGZ','Kyrgyzstan','+996','KGS'),
('KH','KHM','Cambodia','+855','KHR'),
('KI','KIR','Kiribati','+686','AUD'),
('KN','KNA','Saint Kitts and Nevis','+1869','XCD'),
('KR','KOR','Korea, Republic of','+82','KRW'),
('KW','KWT','Kuwait','+965','KWD'),
('LA','LAO','Lao People''s Democratic Republic','+856','LAK'),
('LB','LBN','Lebanon','+961','LBP'),
('LR','LBR','Liberia','+231','LRD'),
('LY','LBY','Libya','+218','LYD'),
('LC','LCA','Saint Lucia','+1758','XCD'),
('LI','LIE','Liechtenstein','+423','CHF'),
('LK','LKA','Sri Lanka','+94','LKR'),
('LS','LSO','Lesotho','+266','LSL'),
('LT','LTU','Lithuania','+370','EUR'),
('LU','LUX','Luxembourg','+352','EUR'),
('LV','LVA','Latvia','+371','EUR'),
('MO','MAC','Macao','+853','MOP'),
('MF','MAF','Saint Martin (French part)','+590','EUR'),
('MA','MAR','Morocco','+212','MAD'),
('MC','MCO','Monaco','+377','EUR'),
('MD','MDA','Moldova, Republic of','+373','MDL'),
('MG','MDG','Madagascar','+261','MGA'),
('MV','MDV','Maldives','+960','MVR'),
('MX','MEX','Mexico','+52','MXN'),
('MH','MHL','Marshall Islands','+692','USD'),
('MK','MKD','North Macedonia','+389','MKD'),
('ML','MLI','Mali','+223','XOF'),
('MT','MLT','Malta','+356','EUR'),
('MM','MMR','Myanmar','+95','MMK'),
('ME','MNE','Montenegro','+382','EUR'),
('MN','MNG','Mongolia','+976','MNT'),
('MP','MNP','Northern Mariana Islands','+1670','USD'),
('MZ','MOZ','Mozambique','+258','MZN'),
('MR','MRT','Mauritania','+222','MRU'),
('MS','MSR','Montserrat','+1664','XCD'),
('MQ','MTQ','Martinique','+596','EUR'),
('MU','MUS','Mauritius','+230','MUR'),
('MW','MWI','Malawi','+265','MWK'),
('MY','MYS','Malaysia','+60','MYR'),
('YT','MYT','Mayotte','+262','EUR'),
('NA','NAM','Namibia','+264','NAD'),
('NC','NCL','New Caledonia','+687','XPF'),
('NE','NER','Niger','+227','XOF'),
('NF','NFK','Norfolk Island','+672','AUD'),
('NG','NGA','Nigeria','+234','NGN'),
('NI','NIC','Nicaragua','+505','NIO'),
('NU','NIU','Niue','+683','NZD'),
('NL','NLD','Netherlands','+31','EUR'),
('NO','NOR','Norway','+47','NOK'),
('NP','NPL','Nepal','+977','NPR'),
('NR','NRU','Nauru','+674','AUD'),
('NZ','NZL','New Zealand','+64','NZD'),
('OM','OMN','Oman','+968','OMR'),
('PK','PAK','Pakistan','+92','PKR'),
('PA','PAN','Panama','+507','USD'),
('PN','PCN','Pitcairn','+64','NZD'),
('PE','PER','Peru','+51','PEN'),
('PH','PHL','Philippines','+63','PHP'),
('PW','PLW','Palau','+680','USD'),
('PG','PNG','Papua New Guinea','+675','PGK'),
('PL','POL','Poland','+48','PLN'),
('PR','PRI','Puerto Rico','+1787','USD'),
('KP','PRK','Korea, Democratic People''s Republic of','+850','KPW'),
('PT','PRT','Portugal','+351','EUR'),
('PY','PRY','Paraguay','+595','PYG'),
('PS','PSE','Palestine, State of','+970','JOD'),
('PF','PYF','French Polynesia','+689','XPF'),
('QA','QAT','Qatar','+974','QAR'),
('RE','REU','Réunion','+262','EUR'),
('RO','ROU','Romania','+40','RON'),
('RU','RUS','Russian Federation','+7','RUB'),
('RW','RWA','Rwanda','+250','RWF'),
('SA','SAU','Saudi Arabia','+966','SAR'),
('SD','SDN','Sudan','+249','SDG'),
('SN','SEN','Senegal','+221','XOF'),
('SG','SGP','Singapore','+65','SGD'),
('GS','SGS','South Georgia and the South Sandwich Islands','+500','GBP'),
('SH','SHN','Saint Helena, Ascension and Tristan da Cunha','+290','SHP'),
('SJ','SJM','Svalbard and Jan Mayen','+47','NOK'),
('SB','SLB','Solomon Islands','+677','SBD'),
('SL','SLE','Sierra Leone','+232','SLE'),
('SV','SLV','El Salvador','+503','USD'),
('SM','SMR','San Marino','+378','EUR'),
('SO','SOM','Somalia','+252','SOS'),
('PM','SPM','Saint Pierre and Miquelon','+508','EUR'),
('RS','SRB','Serbia','+381','RSD'),
('SS','SSD','South Sudan','+211','SSP'),
('ST','STP','Sao Tome and Principe','+239','STN'),
('SR','SUR','Suriname','+597','SRD'),
('SK','SVK','Slovakia','+421','EUR'),
('SI','SVN','Slovenia','+386','EUR'),
('SE','SWE','Sweden','+46','SEK'),
('SZ','SWZ','Eswatini','+268','SZL'),
('SX','SXM','Sint Maarten (Dutch part)','+1721','XCG'),
('SC','SYC','Seychelles','+248','SCR'),
('SY','SYR','Syrian Arab Republic','+963','SYP'),
('TC','TCA','Turks and Caicos Islands','+1649','USD'),
('TD','TCD','Chad','+235','XAF'),
('TG','TGO','Togo','+228','XOF'),
('TH','THA','Thailand','+66','THB'),
('TJ','TJK','Tajikistan','+992','TJS'),
('TK','TKL','Tokelau','+690','NZD'),
('TM','TKM','Turkmenistan','+993','TMT'),
('TL','TLS','Timor-Leste','+670','USD'),
('TO','TON','Tonga','+676','TOP'),
('TT','TTO','Trinidad and Tobago','+1868','TTD'),
('TN','TUN','Tunisia','+216','TND'),
('TR','TUR','Türkiye','+90','TRY'),
('TV','TUV','Tuvalu','+688','AUD'),
('TW','TWN','Taiwan, Province of China','+886','TWD'),
('TZ','TZA','Tanzania, United Republic of','+255','TZS'),
('UG','UGA','Uganda','+256','UGX'),
('UA','UKR','Ukraine','+380','UAH'),
('UM','UMI','United States Minor Outlying Islands','+1','USD'),
('UY','URY','Uruguay','+598','UYU'),
('US','USA','United States','+1','USD'),
('UZ','UZB','Uzbekistan','+998','UZS'),
('VA','VAT','Holy See (Vatican City State)','+39','EUR'),
('VC','VCT','Saint Vincent and the Grenadines','+1784','XCD'),
('VE','VEN','Venezuela, Bolivarian Republic of','+58','VES'),
('VG','VGB','Virgin Islands, British','+1284','USD'),
('VI','VIR','Virgin Islands, U.S.','+1340','USD'),
('VN','VNM','Viet Nam','+84','VND'),
('VU','VUT','Vanuatu','+678','VUV'),
('WF','WLF','Wallis and Futuna','+681','XPF'),
('WS','WSM','Samoa','+685','WST'),
('YE','YEM','Yemen','+967','YER'),
('ZA','ZAF','South Africa','+27','ZAR'),
('ZM','ZMB','Zambia','+260','ZMW'),
('ZW','ZWE','Zimbabwe','+263','ZWG')
on conflict(iso2) do nothing;
insert into public.job_categories(code,name,description,sort_order) values
('administration','Administration','Office administration and business support.',10),
('accounting_finance','Accounting & Finance','Accounting, bookkeeping, treasury and financial control.',20),
('human_resources','Human Resources','Recruitment, people operations and employee relations.',30),
('engineering','Engineering','Engineering and technical delivery roles.',40),
('information_technology','Information Technology','IT infrastructure, systems and technical support.',50),
('product_development','Product & Development','Product management, software and product development.',60),
('sales','Sales','Sales operations, account management and business sales.',70),
('marketing','Marketing','Brand, communications, performance and digital marketing.',80),
('customer_support','Customer Support','Customer service and support operations.',90),
('operations','Operations','Business operations and service delivery.',100),
('logistics_supply_chain','Logistics & Supply Chain','Warehousing, procurement, transport and supply chain.',110),
('procurement','Procurement','Purchasing, vendor sourcing and procurement.',120),
('legal_compliance','Legal & Compliance','Legal services, governance, risk and compliance.',130),
('design_creative','Design & Creative','Graphic, product, visual and creative design.',140),
('quality_assurance','Quality Assurance','Testing, quality control and process assurance.',150),
('research_development','Research & Development','Research, innovation and development.',160),
('business_development','Business Development','Partnerships, growth and strategic business development.',170),
('project_management','Project Management','Project planning, delivery and programme management.',180),
('data_analytics','Data & Analytics','Data analysis, reporting and business intelligence.',190),
('retail_ecommerce','Retail & E-commerce','Retail, merchandising and e-commerce operations.',200)
on conflict(code) do nothing;
insert into public.employee_types(code,name,description,sort_order) values
('permanent','Permanent','Ongoing employment with no predetermined end date.',10),
('probationary','Probationary','Employment during an initial probation period.',20),
('fixed_term','Fixed-term','Employment for an agreed fixed duration.',30),
('trainee','Trainee','Structured training or entry-level employment.',40)
on conflict(code) do nothing;
insert into public.work_shifts(code,name,description,sort_order) values
('general','General','Standard daytime work schedule.',10),
('morning','Morning','Morning work shift.',20),
('evening','Evening','Evening work shift.',30),
('night','Night','Overnight work shift.',40)
on conflict(code) do nothing;
insert into public.leave_types(code,name,description,sort_order) values
('annual','Annual Leave','Planned annual or vacation leave.',10),
('sick','Sick Leave','Leave for illness or health-related absence.',20),
('casual','Casual Leave','Short-notice personal leave.',30),
('maternity','Maternity Leave','Leave related to pregnancy and childbirth.',40),
('paternity','Paternity Leave','Leave related to the birth or adoption of a child.',50)
on conflict(code) do nothing;
insert into public.education_levels(code,name,description,sort_order) values
('high_school','High School','Secondary school education.',10),
('diploma','Diploma','Diploma or equivalent vocational qualification.',20),
('bachelors','Bachelor''s','Undergraduate bachelor degree.',30),
('masters','Master''s','Postgraduate master degree.',40),
('doctorate','Doctorate','Doctoral or PhD qualification.',50)
on conflict(code) do nothing;
insert into public.marital_statuses(code,name,description,sort_order) values
('single','Single','Not currently married.',10),
('married','Married','Currently married.',20),
('divorced','Divorced','Marriage legally dissolved.',30),
('widowed','Widowed','Spouse has died.',40)
on conflict(code) do nothing;
alter table public.employees
  add column if not exists country_iso2 text,
  add column if not exists employee_type_code text,
  add column if not exists work_shift_code text,
  add column if not exists education_level_code text,
  add column if not exists marital_status_code text;
alter table public.employees
  add constraint employees_country_iso2_fkey foreign key (country_iso2) references public.countries(iso2) on update cascade on delete restrict,
  add constraint employees_employee_type_code_fkey foreign key (employee_type_code) references public.employee_types(code) on update cascade on delete restrict,
  add constraint employees_work_shift_code_fkey foreign key (work_shift_code) references public.work_shifts(code) on update cascade on delete restrict,
  add constraint employees_education_level_code_fkey foreign key (education_level_code) references public.education_levels(code) on update cascade on delete restrict,
  add constraint employees_marital_status_code_fkey foreign key (marital_status_code) references public.marital_statuses(code) on update cascade on delete restrict;
alter table public.jobs add column if not exists job_category_code text;
alter table public.jobs
  add constraint jobs_job_category_code_fkey foreign key (job_category_code) references public.job_categories(code) on update cascade on delete restrict,
  add constraint jobs_currency_code_fkey foreign key (currency_code) references public.currencies(code) on update cascade on delete restrict;
create index if not exists countries_name_idx on public.countries(name);
create index if not exists countries_currency_idx on public.countries(currency_code);
create index if not exists job_categories_active_order_idx on public.job_categories(is_active,sort_order,name);
create index if not exists employee_types_active_order_idx on public.employee_types(is_active,sort_order,name);
create index if not exists work_shifts_active_order_idx on public.work_shifts(is_active,sort_order,name);
create index if not exists leave_types_active_order_idx on public.leave_types(is_active,sort_order,name);
create index if not exists education_levels_active_order_idx on public.education_levels(is_active,sort_order,name);
create index if not exists marital_statuses_active_order_idx on public.marital_statuses(is_active,sort_order,name);
create or replace function private.is_active_master_data_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active=true);
$$;
create or replace function private.is_super_admin_master_data() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active=true and p.role_code='super_admin');
$$;
revoke all on function private.is_active_master_data_user() from public,anon,authenticated;
revoke all on function private.is_super_admin_master_data() from public,anon,authenticated;
grant execute on function private.is_active_master_data_user() to authenticated;
grant execute on function private.is_super_admin_master_data() to authenticated;
do $$
declare tbl text; tables text[]:=array['countries','currencies','job_categories','employee_types','work_shifts','leave_types','education_levels','marital_statuses'];
begin
  foreach tbl in array tables loop
    execute format('alter table public.%I enable row level security',tbl);
    execute format('revoke all on table public.%I from public,anon,authenticated',tbl);
    execute format('grant select on table public.%I to authenticated',tbl);
    execute format('drop policy if exists %I on public.%I','active users can read '||tbl,tbl);
    execute format('create policy %I on public.%I for select to authenticated using (private.is_active_master_data_user())','active users can read '||tbl,tbl);
    execute format('drop policy if exists %I on public.%I','super admins manage '||tbl,tbl);
    execute format('create policy %I on public.%I for all to authenticated using (private.is_super_admin_master_data()) with check (private.is_super_admin_master_data())','super admins manage '||tbl,tbl);
  end loop;
end;
$$;
grant insert(code,name,description,sort_order,is_active) on public.job_categories to authenticated;
grant update(name,description,sort_order,is_active) on public.job_categories to authenticated;
grant insert(code,name,description,sort_order,is_active) on public.employee_types to authenticated;
grant update(name,description,sort_order,is_active) on public.employee_types to authenticated;
grant insert(code,name,start_time,end_time,description,sort_order,is_active) on public.work_shifts to authenticated;
grant update(name,start_time,end_time,description,sort_order,is_active) on public.work_shifts to authenticated;
grant insert(code,name,description,sort_order,is_active) on public.leave_types to authenticated;
grant update(name,description,sort_order,is_active) on public.leave_types to authenticated;
grant insert(code,name,description,sort_order,is_active) on public.education_levels to authenticated;
grant update(name,description,sort_order,is_active) on public.education_levels to authenticated;
grant insert(code,name,description,sort_order,is_active) on public.marital_statuses to authenticated;
grant update(name,description,sort_order,is_active) on public.marital_statuses to authenticated;
grant insert(code,name,symbol,decimal_places,sort_order,is_active) on public.currencies to authenticated;
grant update(name,symbol,decimal_places,sort_order,is_active) on public.currencies to authenticated;
grant insert(iso2,iso3,name,phone_code,currency_code,sort_order,is_active) on public.countries to authenticated;
grant update(name,phone_code,currency_code,sort_order,is_active) on public.countries to authenticated;
grant all on public.countries,public.currencies,public.job_categories,public.employee_types,public.work_shifts,public.leave_types,public.education_levels,public.marital_statuses to service_role;
grant insert(full_name,company_id,branch_id,department_id,status,country_iso2,employee_type_code,work_shift_code,education_level_code,marital_status_code) on public.employees to authenticated;
grant insert(title,description,requirements,company_id,department_id,location,employment_type,workplace_type,openings,salary_min,salary_max,currency_code,application_deadline,status,job_category_code) on public.jobs to authenticated;
create or replace function private.validate_employee_master_data()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.country_iso2 is not null and not exists(select 1 from public.countries c where c.iso2=new.country_iso2 and c.is_active=true) then raise exception 'Select an active country.'; end if;
  if new.employee_type_code is not null and not exists(select 1 from public.employee_types t where t.code=new.employee_type_code and t.is_active=true) then raise exception 'Select an active employee type.'; end if;
  if new.work_shift_code is not null and not exists(select 1 from public.work_shifts s where s.code=new.work_shift_code and s.is_active=true) then raise exception 'Select an active work shift.'; end if;
  if new.education_level_code is not null and not exists(select 1 from public.education_levels e where e.code=new.education_level_code and e.is_active=true) then raise exception 'Select an active education level.'; end if;
  if new.marital_status_code is not null and not exists(select 1 from public.marital_statuses m where m.code=new.marital_status_code and m.is_active=true) then raise exception 'Select an active marital status.'; end if;
  return new;
end;
$$;
revoke all on function private.validate_employee_master_data() from public,anon,authenticated;
drop trigger if exists employees_validate_master_data on public.employees;
create trigger employees_validate_master_data before insert or update of country_iso2,employee_type_code,work_shift_code,education_level_code,marital_status_code on public.employees for each row execute function private.validate_employee_master_data();
create or replace function private.validate_job_classifications()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from public.employment_types t where t.code=new.employment_type and t.is_active=true) then raise exception 'Select an active employment type.'; end if;
  if not exists(select 1 from public.work_arrangements w where w.code=new.workplace_type and w.is_active=true) then raise exception 'Select an active work arrangement.'; end if;
  if new.job_category_code is not null and not exists(select 1 from public.job_categories j where j.code=new.job_category_code and j.is_active=true) then raise exception 'Select an active job category.'; end if;
  if new.currency_code is not null and not exists(select 1 from public.currencies c where c.code=new.currency_code and c.is_active=true) then raise exception 'Select an active currency.'; end if;
  return new;
end;
$$;
revoke all on function private.validate_job_classifications() from public,anon,authenticated;
drop trigger if exists jobs_validate_classifications on public.jobs;
create trigger jobs_validate_classifications before insert or update of employment_type,workplace_type,job_category_code,currency_code on public.jobs for each row execute function private.validate_job_classifications();
create or replace function private.set_master_data_updated_at()
returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at:=pg_catalog.now(); return new; end; $$;
revoke all on function private.set_master_data_updated_at() from public,anon,authenticated;
do $$
declare tbl text;
begin
 foreach tbl in array array['countries','currencies','job_categories','employee_types','work_shifts','leave_types','education_levels','marital_statuses'] loop
  execute format('drop trigger if exists %I on public.%I',tbl||'_updated_at',tbl);
  execute format('create trigger %I before update on public.%I for each row execute function private.set_master_data_updated_at()',tbl||'_updated_at',tbl);
 end loop;
end;
$$;
insert into public.departments(company_id,name,description,status)
select c.id,d.name,d.description,'active'
from public.companies c
cross join (values
  ('Administration','Office administration and business support.'),
  ('Human Resources','Recruitment and people operations.'),
  ('Finance & Accounts','Accounting, payroll and financial control.'),
  ('Information Technology','IT systems and technical support.'),
  ('Sales','Sales and account management.'),
  ('Marketing','Brand and marketing operations.'),
  ('Operations','Business operations and service delivery.'),
  ('Customer Support','Customer service and support operations.'),
  ('Product & Development','Product and technology development.'),
  ('Legal & Compliance','Legal services, governance and compliance.'),
  ('Procurement & Supply Chain','Purchasing and supply chain operations.')
) as d(name,description)
where c.status='active'
on conflict(company_id,name) do nothing;
