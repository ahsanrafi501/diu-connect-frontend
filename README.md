# DIU Connect Frontend

DIU Connect is a final-year software engineering project for Daffodil International University. The web interface helps students, alumni, and faculty discover people, collaborate on projects, and find opportunities.

The frontend uses Next.js, TypeScript, and shadcn/ui. The API lives in the separate [DIU Connect Backend](https://github.com/ahsanrafi501/diu-connect-backend) repository.

## Run locally

Use Node.js 24 and npm. From this repository, run:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. The public home page runs with no backend configuration.

## Verify

```sh
npm run typecheck
npm run lint
npm run build
```
