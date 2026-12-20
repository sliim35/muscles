# Muscles

An interactive 3D guide to every human muscle for medical students, in Russian and English with Latin terms. Free and non-commercial. In development.

Интерактивный 3D-атлас мышц человека для студентов-медиков. В разработке.

Content is checked by AI against cited sources, not by a medical professional. Do not use it for diagnosis or treatment.

- [Product brief](PRODUCT.md)
- [Decisions](docs/decisions/) and [research](docs/research/)
- [How the agents work](agents/README.md)

## Run it

Node 24 and pnpm are required.

```sh
pnpm install
pnpm exec playwright install chromium
pnpm dev
pnpm verify
```
