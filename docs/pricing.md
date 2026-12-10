# Pricing (proposed, shown as "after launch"; nobody pays yet)

Prices live in `apps/platform/src/lib/pricing.ts` and `apps/web/src/content/pricing.ts` (keep them in step).

## Proposal (monthly, per clinic; AI per doctor)

| | Egypt (EGP) | Saudi (SAR) |
|---|---|---|
| Fixed plan, every module, up to 25 users | 899 | 349 |
| Flexible plan core (calendar, patients, services, team) | 299 | 129 |
| + Billing / Packages / Inventory / Reports / CRM | 149 / 79 / 149 / 99 / 199 | 49 / 25 / 49 / 35 / 69 |
| AI assistant add-on, per doctor | 149 | 29 |

Yearly = 10 months. Early clinics get a special price.

## Market check (December 2026)

| Product | Market | Price |
|---|---|---|
| [Namra](https://www.getnamra.com/blog/clinic-management-software) | Egypt | from 499 EGP / month |
| [Tabbaba](https://tabbaba.com/en/clinic-management-software-pricing-egypt/) | Egypt | 799 (1 doctor), 1,599 (3 doctors), 3,299 (8 doctors) EGP / month + 2,500 setup; AI WhatsApp bot 649-1,199 |
| [ScheckUp](https://scheckup.com/) | Egypt | free queue tier; 1,035-1,710 EGP / month; or 5 EGP per visit |
| [TabibSoft](https://tabibsoft.com/) | Egypt | one-time 25,000-100,000 EGP + 15% yearly support |
| Ready-made clinic SaaS ([B-IT survey](https://b-it.co/ar/resources/clinic-management-saudi-arabia)) | Saudi | 600-4,000 SAR / month |
| Clinicea | Saudi / Gulf | $59-89 per practitioner / month |
| [Sina Clinical](https://sina.stetholink.app/pricing) (AI notes) | Saudi | 29-59 SAR per physician; AI add-ons 9-19 SAR |
| Zenoti | Gulf | from ~$300 / month |

**Position**: Egypt, above the cheapest starter (Namra 499) on the core, but the full product for the whole clinic (899) costs about the same as Tabbaba's single-doctor plan and about half of its 3-doctor plan, with no setup fee. Saudi, well under the 600 SAR floor of local SaaS and under one Clinicea seat, until ZATCA and NPHIES are done. AI is cheaper than the WhatsApp AI bots in Egypt and in line with Sina's AI add-ons in Saudi.

## Margin (> 95%)
- AI: spend per doctor per month is capped at 5% of the add-on price (`AI_USD_CAP`: $0.14 Egypt ≈ 150 summaries, $0.38 Saudi), enforced in code. A summary costs about $0.001 on Claude Haiku 5.5.
- Hosting: about $20 / month for everything. Above ~25 paying clinics the per-clinic hosting share drops under 5% of the Egypt fixed price.
- WhatsApp message fees (Meta) are passed through at cost, as the pricing FAQ says.
