This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/basic-features/font-optimization) to automatically optimize and load Inter, a custom Google Font.

## Spotify archive CLI

The archive CLI can organise archived playlist JSON files using the local Spotify folder hierarchy:

```bash
yarn archive organise <spotify-user-id>
```

The `all` command performs this organisation after archiving playlists and saved tracks:

```bash
yarn archive all <spotify-user-id>
```

This requires Python 3 and the Spotify desktop app's local folder cache. If Python is not available as `python` on Windows or `python3` on macOS/Linux, set the `PYTHON` environment variable to its executable. The folder reader may also require `python-snappy` when the cache is compressed.
Initialize the [spotify-folders](https://github.com/mikez/spotify-folders) submodule after cloning this repository:

```bash
git submodule update --init --recursive
```

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
