# Nexum Future

Build a complete, functional, secure-by-design, multilingual banking intelligence web application named NEXUM AI (Enterprise Banking Intelligence Platform - Predict. Prevent. Optimize) based on the attached specification.

Key requirements to implement for the Phase A working MVP:
1. Complete Multilingual System:
- Uzbek (uz, default), Russian (ru), English (en) with live switcher.
- Full translations for all navigation, metrics, table headers, badges, alerts, and tooltips.

2. Application Modes:
- Server-controlled Demo Mode enabled by default with a visible DEMO badge and one-click data reset.
- Self-contained, reproducible synthetic credit portfolio (1,000+ realistic loan records with IDs, borrower names, sectors, amounts in UZS/USD, interest rates, DTI, NPL status, delinquency indicators).
- No external paid APIs or tokens required.

3. Executive Command Center Dashboard:
- Portfolio health overview, total exposure, NPL ratio & trend, high-risk sector alerts, total ECL allowance, and trend charts.
- Quick navigation to high-risk alerts and loan inspection.

4. Aloqabank Case Study Evidence Center:
- Reference analysis showing real business problem: 2026 NPL growth (477B to 810B UZS, 23.15T portfolio, 3.5% NPL ratio), loan impairment allowance dynamics, and public reference citations (CBU).

5. Credit Intelligence & Early Warning Engine:
- Borrower risk categorization (Low, Medium, High, Critical).
- Early Warning signals (cash flow drop, delayed supplier payments, debt service stress) with severity tags, risk triggers, and recommended actions.

6. Explainable AI:
- Feature importance and risk driver breakdown for credit decisions (debt-to-income, liquidity ratio, industry risk, payment history) with positive and negative contribution indicators.

7. Loan Rescue AI:
- Interactive loan restructuring simulator: adjust tenor, interest rate, grace period, or collateral to simulate alternative outcomes, recalculate probability of default, and forecast loss reduction.

8. Financial Digital Twin:
- Stress testing engine: simulate macroeconomic shocks (e.g., UZS devaluation, benchmark rate hike, agriculture/construction sector shock) and view portfolio impact on NPL and capital adequacy.

9. Decision & Outcome Tracker:
- Auditable action log of simulated decisions, risk overrides, and restructuring proposals.

10. Executive AI Copilot:
- Banking intelligence assistant for portfolio queries, risk summaries, and scenario guidance.

11. Design & UX:
- Premium enterprise fintech design (clean dark/light modes, dense data tables with pagination, search, sorting, and filters, responsive across desktop and mobile, charts via Recharts, Lucide icons).

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://nexum-future.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/cc164653-0c83-46ec-8221-3eea5993b934).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
