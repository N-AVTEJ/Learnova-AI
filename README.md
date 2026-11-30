## Getting Started

Configure the backend environment in `backend/.env` using `backend/.env.example`,
then install the backend and frontend dependencies. From the repository root, run:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..\frontend
npm install
npm run dev
```

`npm run dev` starts the local API and waits for its health check before starting
Next.js. The API uses `backend/.venv` when available. If the API is already
running and healthy, the frontend reuses it. To point at a different API, set
`API_URL` before starting the frontend. Next.js hot reloads frontend changes;
restart the development command after changing backend code.

Open [http://localhost:3000](http://localhost:3000) when both services are ready.

Set `YOUTUBE_API_KEY` in `backend/.env` to enable concept-specific YouTube
learning resources. The key is used only by FastAPI; if it is not configured
or the YouTube API is unavailable, the resource panels show an empty state.
Restart the local development command after changing the backend environment file.

The development command forwards Next.js options, for example:

```powershell
npm run dev -- --port 3001
```

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
