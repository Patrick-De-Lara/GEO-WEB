# Authentication Setup Guide

## 🔐 Authentication Flow

This application uses **Laravel Sanctum** for API authentication with **React Router v7**.

### Features
- ✅ Username/Password login
- ✅ Token-based authentication (24-hour expiry)
- ✅ Protected routes with middleware
- ✅ Auto token validation
- ✅ Remember me functionality
- ✅ Dark mode support

---

## 📁 Project Structure

```
app/
├── routes/              # Pages
│   ├── home.tsx        # Public home page
│   ├── login.tsx       # Login page with form action
│   └── dashboard.tsx   # Protected dashboard
│
├── hooks/              # Custom React Hooks
│   └── useAuth.ts      # Authentication hook
│
├── middleware/         # Route middleware
│   └── auth.ts         # Authentication guards
│
└── utils/              # Utilities
    ├── api.ts          # API request wrapper
    └── auth.ts         # Auth helper functions
```

---

## 🚀 Setup Instructions

### 1. Configure Environment Variables

Edit `.env` in the root:

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

### 2. Ensure Laravel API is Running

Make sure your Laravel API is running on `http://localhost:8000`

### 3. Configure CORS in Laravel

In `config/cors.php`:

```php
'paths' => ['api/*'],
'allowed_methods' => ['*'],
'allowed_origins' => ['http://localhost:5173'],
'allowed_headers' => ['*'],
'supports_credentials' => true,
```

### 4. Run the React App

```bash
npm run dev
```

Visit: `http://localhost:5173`

---

## 📄 Available Routes

| Route | Description | Protected |
|-------|-------------|-----------|
| `/` | Home page | No |
| `/login` | Login page | No (redirects if authenticated) |
| `/dashboard` | User dashboard | Yes (requires authentication) |

---

## 🔧 How to Use

### Creating a Protected Route

```typescript
// app/routes/protected-page.tsx
import { redirect } from "react-router";
import type { Route } from "./+types/protected-page";
import { requireAuth } from "~/middleware/auth";

export async function loader({ request }: Route.LoaderArgs) {
  return requireAuth(); // Redirects to /login if not authenticated
}

export default function ProtectedPage() {
  return <div>This is a protected page</div>;
}
```

### Using Authentication in Components

```typescript
import { useAuth } from "~/hooks/useAuth";

export default function MyComponent() {
  const { user, isAuthenticated, loading, logout } = useAuth();

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {isAuthenticated ? (
        <p>Welcome, {user.username}</p>
      ) : (
        <p>Please login</p>
      )}
    </div>
  );
}
```

### Making Authenticated API Calls

```typescript
import { api } from "~/utils/api";

// Automatically includes auth token
const response = await api.checkToken();
const userData = await api.getUser();
```

---

## 🔑 API Endpoints (Laravel)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/login` | Login user | No |
| POST | `/api/logout` | Logout user | Yes |
| GET | `/api/check` | Validate token | Yes |
| GET | `/api/user` | Get current user | Yes |

---

## 🎨 Pages Overview

### Login Page (`/login`)
- Username/password form
- Error handling
- Social login buttons (UI only)
- Auto-redirect if already authenticated
- Loading states

### Home Page (`/`)
- Shows different content for authenticated/guest users
- Navigation with login/logout buttons
- Link to dashboard

### Dashboard (`/dashboard`)
- Protected route (requires login)
- Displays user information
- Logout functionality

---

## 🛠️ Utility Functions

### `app/utils/auth.ts`

```typescript
getAuthToken()           // Get stored token
getUser()                // Get stored user object
isAuthenticated()        // Check if user is authenticated
setAuth(token, user, expires) // Store auth data
clearAuth()              // Clear all auth data
```

### `app/utils/api.ts`

```typescript
api.login(username, password)  // Login
api.logout()                   // Logout
api.checkToken()               // Validate token
api.getUser()                  // Get user data
```

---

## 🐛 Troubleshooting

### CORS Errors
- Ensure Laravel CORS is configured correctly
- Add `http://localhost:5173` to allowed origins
- Enable credentials support

### Token Expired
- Tokens expire after 24 hours
- User will be redirected to login automatically
- Check `/api/check` endpoint for validation

### TypeScript Errors
Run type generation:
```bash
npm run typecheck
```

---

## 📚 Tech Stack

- **Frontend**: React 19, React Router v7, Tailwind CSS v4
- **Backend**: Laravel, Sanctum
- **Build Tool**: Vite
- **Language**: TypeScript

---

## 🎯 Next Steps

1. Add password reset functionality
2. Add user registration
3. Implement refresh tokens
4. Add social authentication (Google, GitHub)
5. Add profile management
6. Add role-based access control

