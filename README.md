# GEO-WEB

IP Geolocation Dashboard built with React Router v7, TypeScript, and Tailwind CSS.

## Features

- 🗺️ Interactive map visualization with Leaflet
- 🔍 IP address geolocation search
- 📊 Search history tracking with statistics
- 🔐 Laravel Sanctum token-based authentication
- 🚀 Server-side rendering (SSR)
- ⚡️ Hot Module Replacement (HMR)
- 🔒 TypeScript by default
- 🎉 TailwindCSS for styling

## Prerequisites

- Node.js 20 or higher
- npm or yarn
- **Laravel API Backend** - See [Geo-API repository](https://github.com/Patrick-De-Lara/Geo-API) for backend setup

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/GEO-WEB.git
cd GEO-WEB
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Configuration

Create a `.env` file in the root directory:

```bash
VITE_API_BASE_URL=http://localhost:8000/api
```

**Note**: Replace `http://localhost:8000` with your Laravel API URL.

### 4. Start the Backend API

**Important**: Make sure the Laravel API is running before starting the frontend.

For API setup instructions, visit the [Geo-API repository](https://github.com/your-username/Geo-API).

```bash
# In the Geo-API directory
php artisan serve
```

### 5. Start the Development Server

```bash
npm run dev
```

Your application will be available at `http://localhost:5173`.

### 6. Login

Use the credentials from your Laravel database to login to the dashboard.

## Project Structure

```
GEO-WEB/
├── app/
│   ├── routes/           # Route components
│   │   ├── dashboard.tsx # Main map dashboard
│   │   ├── history.tsx   # Search history page
│   │   ├── login.tsx     # Login page
│   │   └── home.tsx      # Home page
│   ├── hooks/            # Custom React hooks
│   │   └── useAuth.ts    # Authentication hook
│   ├── utils/            # Utility functions
│   │   ├── api.ts        # API client
│   │   └── auth.ts       # Auth helpers
│   └── routes.ts         # Route configuration
├── public/               # Static assets
├── build/                # Production build output
└── .env                  # Environment variables
```

## Available Scripts

```bash
# Start development server
npm run dev

# Type checking
npm run typecheck
## Deployment

### Docker Deployment

Build and run using Docker:

```bash
# Build the image
docker build -t geo-web .

# Run the container
docker run -p 3000:3000 \
  -e VITE_API_BASE_URL=https://your-api-url.com/api \
  geo-web
```

The containerized application can be deployed to:

- AWS ECS
- Google Cloud Run
- Azure Container Apps
- Digital Ocean App Platform
- Fly.io
- Railway
- Herokur Deployment

To build and run using Docker:

```bash
docker build -t my-app .

# Run the container
docker run -p 3000:3000 my-app
```

The containerized application can be deployed to any platform that supports Docker, including:

- AWS ECS
- Google Cloud Run
- Azure Container Apps
- Digital Ocean App Platform
- Fly.io
- Railway

## API Integration

This frontend connects to a Laravel backend API. The API handles:

- User authentication (Laravel Sanctum)
- IP geolocation lookups
- Search history management
- Statistics tracking

**For API setup, configuration, and endpoints**, please refer to the [Geo-API repository](https://github.com/Patrick-De-Lara/Geo-API).

## Authentication

The application uses Laravel Sanctum token-based authentication:

1. User logs in via `/login`
2. Token is stored in `localStorage`
3. Token is sent with every API request via `Authorization: Bearer {token}` header
4. Protected routes validate token with `/api/check` endpoint

## Technologies Used

- **React 19** - UI library
- **React Router v7** - Routing and SSR
- **TypeScript** - Type safety
- **Tailwind CSS v4** - Styling
- **Leaflet** - Interactive maps
- **Vite** - Build tool

## License

This project is open source and available under the [MIT License](LICENSE).

---

Built with ❤️ using React Router v7d CSS](https://tailwindcss.com/) already configured for a simple default starting experience. You can use whatever CSS framework you prefer.

---

Built with ❤️ using React Router.
